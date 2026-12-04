import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { account, identityServer } from "./fixtures/identity-server";
import { readyTelegram, telegramUser } from "./fixtures/telegram";
import { renderRoute } from "./render-route";

const server = identityServer();

it("新账号只在绑定成功且重新读取会员资料后显示已绑定", async () => {
  vi.stubEnv("VITE_TELEGRAM_BOT_ID", "123456");
  let bound = false;
  let body: unknown;
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        ...account,
        telegram: bound ? { bound, displayName: "河流" } : { bound },
      }),
    ),
    http.post("*/api/v1/me/telegram/bind", async ({ request }) => {
      body = await request.json();
      bound = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute("/me/security");
  await readyTelegram((_, done) => done(telegramUser));
  expect(screen.getByText("未绑定")).toBeDefined();
  expect(screen.queryByText("河流")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "绑定 Telegram 账号" }));

  expect(await screen.findByText("已绑定")).toBeDefined();
  expect(screen.getByText("河流")).toBeDefined();
  expect(body).toEqual({ ...telegramUser, id: "91", auth_date: "1780000000" });
});

it("用户授权期间已切换账号时不向新账号发起绑定", async () => {
  vi.stubEnv("VITE_TELEGRAM_BOT_ID", "123456");
  let userId = account.userId;
  const bind = vi.fn(() => new HttpResponse(null, { status: 204 }));
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json({ ...account, userId })),
    http.post("*/api/v1/me/telegram/bind", bind),
  );
  await renderRoute("/me/security");
  await readyTelegram((_, done) => done(telegramUser));
  userId = "new-test-member";

  fireEvent.click(screen.getByRole("button", { name: "绑定 Telegram 账号" }));

  expect(await screen.findByText("当前登录账号已切换，请核对后重新授权。")).toBeDefined();
  expect(bind).not.toHaveBeenCalled();
});
