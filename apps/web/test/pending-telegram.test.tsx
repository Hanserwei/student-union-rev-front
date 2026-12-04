import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, expect, it } from "vitest";
import { watchSessionChanges } from "../src/features/identity/api/session";
import {
  clearTelegram,
  handOffTelegram,
  readTelegram,
} from "../src/features/identity/auth/pending-telegram";
import { account, fillCredentials, identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();
const pending = { pendingTelegramToken: "fixture-proof", displayName: "待绑定会员" };
afterEach(clearTelegram);

function captureRegistration(): { body?: unknown } {
  const captured: { body?: unknown } = {};
  server.use(
    http.post("*/api/v1/public/auth/register", async ({ request }) => {
      captured.body = await request.json();
      return HttpResponse.json(account, { status: 201 });
    }),
  );
  return captured;
}

it("直接进入普通注册时丢弃此前中断的回流凭据", async () => {
  const previous = handOffTelegram(pending);
  const captured = captureRegistration();
  await renderRoute("/register");
  await screen.findByLabelText("用户名");
  fillCredentials(true);

  fireEvent.click(screen.getByRole("button", { name: "注册" }));

  await screen.findByText("小河");
  expect(captured.body).not.toHaveProperty("pendingTelegramToken");
  expect(readTelegram(previous)).toBeUndefined();
});

it("另一标签页切换账号后，已打开的回流注册表单不再提交上一身份", async () => {
  const captured = captureRegistration();
  const router = await renderRoute("/login");
  const flow = handOffTelegram(pending);
  await act(() => router.navigate({ to: "/register", state: { telegramRegistration: flow } }));
  await screen.findByText("待绑定会员");
  fillCredentials(true);

  const stop = watchSessionChanges(router.options.context.queryClient);
  const otherTab = new BroadcastChannel("su.web.session");
  try {
    otherTab.postMessage("changed");
    await waitFor(() => expect(screen.queryByText("待绑定会员")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "注册" }));

    await screen.findByText("小河");
    expect(captured.body).not.toHaveProperty("pendingTelegramToken");
  } finally {
    stop();
    otherTab.close();
  }
});

it("离开回流注册页后从历史记录返回也不会恢复原凭据", async () => {
  const router = await renderRoute("/login");
  const flow = handOffTelegram(pending);
  await act(() => router.navigate({ to: "/register", state: { telegramRegistration: flow } }));
  await screen.findByText("待绑定会员");

  await act(() => router.navigate({ to: "/login" }));
  await screen.findByRole("heading", { name: "登录" });
  await act(() => router.history.back());

  await screen.findByRole("heading", { name: "注册账号" });
  expect(screen.queryByText("待绑定会员")).toBeNull();
  expect(readTelegram(flow)).toBeUndefined();
});

it("在同一注册地址重新发起普通注册时清除回流预览和提交凭据", async () => {
  const router = await renderRoute("/login");
  const flow = handOffTelegram(pending);
  await act(() => router.navigate({ to: "/register", state: { telegramRegistration: flow } }));
  await screen.findByText("待绑定会员");

  await act(() => router.navigate({ to: "/register", state: {} }));

  expect(screen.queryByText("待绑定会员")).toBeNull();
  expect(readTelegram(flow)).toBeUndefined();
});
