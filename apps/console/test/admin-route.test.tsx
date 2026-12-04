import { cleanup, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { renderRoute } from "./render-route";

const server = setupServer(
  http.get("*/api/v1/review/cities", () => HttpResponse.json([])),
  http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([])),
  http.get("*/api/v1/admin/regions/stats", () =>
    HttpResponse.json({ enabledCities: 0, totalCities: 0, enabledDistricts: 0, totalDistricts: 0 }),
  ),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

it.each(["ADMIN", "REVIEWER"])("%s 可进入审核工作台并查看城市授权状态", async (role) => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({ username: "operator", favoriteCount: 0, roles: [role] }),
    ),
  );
  await renderRoute("/review/listings");
  expect(await screen.findByRole("heading", { name: "暂无获准审核的启用站点" })).toBeDefined();
});

it("审核员直达管理页时收到 403 提示与返回审核工作台的入口", async () => {
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json({ favoriteCount: 0, roles: ["REVIEWER"] })),
  );
  const router = await renderRoute("/admin/regions");
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "当前账号没有管理员权限");
  expect(router.state.location.pathname).toBe("/forbidden");
  expect(screen.getByRole("link", { name: "返回审核工作台" })).toBeDefined();
});

it("管理员直达地区页时可以查看运营导航", async () => {
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json({ favoriteCount: 0, roles: ["ADMIN"] })),
  );
  await renderRoute("/admin/regions");
  expect(await screen.findByRole("heading", { name: "地区站点" })).toBeDefined();
  expect(screen.queryByRole("combobox", { name: "工作城市" })).toBeNull();
});

it("普通会员已有登录会话时提示换号", async () => {
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json({ favoriteCount: 0, roles: ["MEMBER"] })),
  );
  await renderRoute("/login");
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "当前账号无控制台访问权限",
  );
  expect(screen.getByRole("button", { name: "退出登录" })).toBeDefined();
});
