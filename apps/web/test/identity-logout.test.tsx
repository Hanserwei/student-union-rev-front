import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { handOffTelegram, readTelegram } from "../src/features/identity/auth/pending-telegram";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

it("确认退出后会员入口和私有缓存一同清空", async () => {
  server.use(http.post("*/api/v1/auth/logout", () => new HttpResponse(null, { status: 204 })));
  const router = await renderRoute("/me");
  const client = router.options.context.queryClient;
  for (const area of ["favorites", "real-shots", "invites", "reports"])
    client.setQueryData(["me", area], ["previous-account"]);
  const flow = handOffTelegram({ pendingTelegramToken: "stale-proof" });
  fireEvent.click(await screen.findByRole("button", { name: "退出登录" }));

  fireEvent.click(await screen.findByRole("button", { name: "确认退出" }));

  expect(await screen.findByRole("link", { name: "登录" })).toBeDefined();
  expect(screen.queryByText("小河")).toBeNull();
  expect(readTelegram(flow)).toBeUndefined();
  expect(client.getQueriesData({ queryKey: ["me"] })).toEqual([[["me", "session"], null]]);
});

it("退出已生效但 CSRF 轮换失败时仍应按服务端会话移除个人数据", async () => {
  let member = true;
  let pingCount = 0;
  server.use(
    http.get("*/api/v1/me", () =>
      member
        ? HttpResponse.json({ favoriteCount: 0, username: "river" })
        : new HttpResponse(null, { status: 401 }),
    ),
    http.get("*/api/v1/public/ping", () => {
      pingCount++;
      return pingCount === 1 ? new HttpResponse(null, { status: 503 }) : HttpResponse.json({});
    }),
    http.post("*/api/v1/auth/logout", () => {
      member = false;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom 场景模拟已持有当前会话的 CSRF Cookie。
  document.cookie = "XSRF-TOKEN=old; Path=/";
  const router = await renderRoute("/me");
  const client = router.options.context.queryClient;
  client.setQueryData(["me", "reports"], ["private-report"]);
  fireEvent.click(await screen.findByRole("button", { name: "退出登录" }));

  fireEvent.click(await screen.findByRole("button", { name: "确认退出" }));

  expect(await screen.findByRole("link", { name: "登录" })).toBeDefined();
  expect(member).toBe(false);
  expect(pingCount).toBe(1);
  expect(client.getQueryData(["me", "reports"])).toBeUndefined();
});
