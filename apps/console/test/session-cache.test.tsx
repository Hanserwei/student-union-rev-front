import { QueryClient } from "@tanstack/react-query";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { transferKeys, useTransferDrawer } from "../src/features/transfer";
import { sessionChanged, watchConsoleSession } from "../src/lib/session";
import { consoleSessionSignal } from "../src/lib/session-requests";
import { renderRoute } from "./render-route";

function setCookie(cookie: string): void {
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom 不会将 MSW 返回的 CSRF Cookie 写入页面。
  document.cookie = cookie;
}
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

it("退出登录后移除工作区私有数据并刷新 CSRF", async () => {
  let guest = false;
  let pings = 0;
  setCookie("XSRF-TOKEN=old; Path=/");
  server.use(
    http.get("*/api/v1/me", () =>
      guest
        ? new HttpResponse(null, { status: 401 })
        : HttpResponse.json({ roles: ["REVIEWER"], favoriteCount: 0 }),
    ),
    http.get("*/api/v1/review/cities", () => HttpResponse.json([])),
    http.post("*/api/v1/auth/logout", () => {
      guest = true;
      setCookie("XSRF-TOKEN=; Max-Age=0; Path=/");
      return new HttpResponse(null, { status: 204 });
    }),
    http.get("*/api/v1/public/ping", () => {
      pings++;
      setCookie("XSRF-TOKEN=fresh; Path=/");
      return HttpResponse.json({});
    }),
  );
  const router = await renderRoute("/review/listings");
  const client = router.options.context.queryClient;
  client.setQueryData(["console", "review", "cd", "detail"], { private: true });
  fireEvent.click(await screen.findByRole("button", { name: "退出登录" }));
  expect(await screen.findByRole("heading", { name: "控制台登录" })).toBeDefined();
  expect(client.getQueryData(["console", "review", "cd", "detail"])).toBeUndefined();
  expect(client.getQueryData(["console", "review", "cities"])).toBeUndefined();
  expect(pings).toBe(1);
});

it("另一个标签页切换账号时先清理本地私有缓存再重建工作区", async () => {
  const local = new QueryClient(),
    other = new QueryClient(),
    refresh = vi.fn();
  local.setQueryData(["console", "admin", "reports"], ["private"]);
  const stop = watchConsoleSession(local, refresh);
  try {
    await sessionChanged(other);
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(local.getQueryData(["console", "admin", "reports"])).toBeUndefined();
  } finally {
    stop();
  }
});

it("会话失效时清空任务列表、详情和抽屉并中止在途文件传输", async () => {
  const client = new QueryClient();
  const list = transferKeys.jobs({ page: 0 });
  const job = transferKeys.job("previous-job");
  client.setQueryData(list, { items: [] });
  client.setQueryData(job, { dataset: "users" });
  useTransferDrawer.getState().openDrawer({ highlightJobId: "previous-job" });
  const signal = consoleSessionSignal(client);

  await sessionChanged(client);

  expect(client.getQueryData(list)).toBeUndefined();
  expect(client.getQueryData(job)).toBeUndefined();
  expect(useTransferDrawer.getState()).toMatchObject({ open: false, highlightJobId: null });
  expect(signal.aborted).toBe(true);
  expect(consoleSessionSignal(client).aborted).toBe(false);
});
