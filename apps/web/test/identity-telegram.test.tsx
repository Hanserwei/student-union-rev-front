import { act, fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { account, fillCredentials, identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();
const telegramUser = { id: 91, first_name: "河流", auth_date: 1780000000, hash: "signed-proof" };
async function confirmTelegram(): Promise<void> {
  await screen.findByLabelText("Telegram 登录");
  const script = document.querySelector<HTMLScriptElement>("script[data-telegram-login]");
  const callback = script?.dataset.onauth?.split("(")[0];
  const signed: unknown = callback && Reflect.get(window, callback);
  if (typeof signed !== "function") throw new Error("未注册 Telegram 签名回调");
  await act(async () => {
    await signed(telegramUser);
  });
}

it("Telegram 已绑定时提交原始签名字段并返回受保护页面", async () => {
  vi.stubEnv("VITE_TELEGRAM_BOT_USERNAME", "test_bot");
  let body: unknown;
  server.use(
    http.post("*/api/v1/public/auth/telegram/login", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ status: "LOGGED_IN", user: account });
    }),
  );
  const router = await renderRoute("/login?redirect=%2Fme%2Fsecurity");

  await confirmTelegram();

  expect(await screen.findByRole("heading", { name: "修改密码" })).toBeDefined();
  expect(router.state.location.pathname).toBe("/me/security");
  expect(body).toEqual({ ...telegramUser, id: "91", auth_date: "1780000000" });
});

it("Telegram 首次登录时仅在内存交接凭据并随注册请求提交", async () => {
  vi.stubEnv("VITE_TELEGRAM_BOT_USERNAME", "test_bot");
  const token = "temporary-test-proof";
  let body: unknown;
  server.use(
    http.post("*/api/v1/public/auth/telegram/login", () =>
      HttpResponse.json({
        status: "REGISTRATION_REQUIRED",
        displayName: "河流",
        pendingTelegramToken: token,
      }),
    ),
    http.post("*/api/v1/public/auth/register", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json(account, { status: 201 });
    }),
  );
  const router = await renderRoute("/login");

  await confirmTelegram();

  expect(await screen.findByText("河流")).toBeDefined();
  expect(router.state.location.href).not.toContain(token);
  expect(JSON.stringify([localStorage, sessionStorage])).not.toContain(token);
  fillCredentials(true);
  fireEvent.click(screen.getByRole("button", { name: "注册" }));
  expect(await screen.findByText("小河")).toBeDefined();
  expect(body).toMatchObject({ pendingTelegramToken: token });
});
