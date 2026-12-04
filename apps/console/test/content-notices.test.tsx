import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { chooseOption } from "./choose-option";
import { contentServer, notice } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
it("切换到全站通知时清除城市，同时保留启用状态和生效条件", async () => {
  const list = vi.fn();
  server.use(
    http.get("*/api/v1/admin/content/notices", ({ request }) => {
      list(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json({ items: [notice], totalElements: 1 });
    }),
  );
  const router = await renderRoute(
    "/admin/content/notices?scope=CITY&cityCode=cd&enabled=true&activeNow=false",
  );
  await screen.findByRole("link", { name: notice.title });
  expect(list).toHaveBeenCalledWith(
    expect.objectContaining({ scope: "CITY", cityCode: "cd", enabled: "true", activeNow: "false" }),
  );
  await chooseOption("通知范围", "全站通知");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));
  await waitFor(() =>
    expect(list).toHaveBeenLastCalledWith({
      scope: "GLOBAL",
      enabled: "true",
      activeNow: "false",
      page: "0",
      size: "20",
    }),
  );
  expect(router.state.location.search).toMatchObject({ scope: "GLOBAL" });
});
it("通知启停遇到版本冲突时重新加载后使用更新版本", async () => {
  const writes = vi.fn();
  let version = 2;
  server.use(
    http.get("*/api/v1/admin/content/notices", () =>
      HttpResponse.json({ items: [{ ...notice, version }], totalElements: 1 }),
    ),
    http.patch("*/api/v1/admin/content/notices/:id/status", async ({ request }) => {
      writes(await request.json());
      if (writes.mock.calls.length === 1) {
        version = 4;
        return HttpResponse.json(
          { code: "CONFLICT", detail: "内容已发生变化" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      return HttpResponse.json({ id: notice.id, version: 5 });
    }),
  );
  await renderRoute("/admin/content/notices");
  fireEvent.click(await screen.findByRole("button", { name: "停用" }));
  fireEvent.click(screen.getByRole("button", { name: "确认停用" }));
  fireEvent.click(await screen.findByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: "停用" }));
  fireEvent.click(screen.getByRole("button", { name: "确认停用" }));
  await waitFor(() =>
    expect(writes).toHaveBeenLastCalledWith({ cityCode: null, expectedVersion: 4, enabled: false }),
  );
  expect(writes).toHaveBeenNthCalledWith(1, { cityCode: null, expectedVersion: 2, enabled: false });
});
