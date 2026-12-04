import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { dashboardServer } from "./dashboard-fixture";
import { renderRoute } from "./render-route";

const { server } = dashboardServer();
it.each([["ADMIN"], ["REVIEWER", "ADMIN"]])("含管理员角色 %s 从首页进入总览", async (...roles) => {
  server.use(http.get("*/api/v1/me", () => HttpResponse.json({ roles, favoriteCount: 0 })));
  const router = await renderRoute("/");
  expect(await screen.findByRole("heading", { name: "工作台总览" })).toBeDefined();
  expect(router.state.location.pathname).toBe("/admin/dashboard");
});
it("纯审核员从首页进入档案审核，侧栏只显示双审核入口", async () => {
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json({ roles: ["REVIEWER"], favoriteCount: 0 })),
    http.get("*/api/v1/review/cities", () => HttpResponse.json([])),
  );
  const router = await renderRoute("/");
  const nav = within(await screen.findByRole("navigation", { name: "工作台" }));
  expect(nav.getAllByRole("link").map((l) => l.textContent)).toEqual(["档案审核", "报告审核"]);
  expect(router.state.location.pathname).toBe("/review/listings");
});

it("管理员访问管理根路径时进入可操作的总览", async () => {
  const router = await renderRoute("/admin");
  expect(await screen.findByRole("heading", { name: "工作台总览" })).toBeDefined();
  expect(router.state.location.pathname).toBe("/admin/dashboard");
});
