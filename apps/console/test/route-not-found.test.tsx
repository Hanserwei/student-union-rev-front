import { fireEvent, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { dashboardServer } from "./dashboard-fixture";
import { renderRoute } from "./render-route";

dashboardServer();

it("管理员访问未知路径时可从中文 404 页返回控制台首页", async () => {
  const router = await renderRoute("/missing-page");
  expect(await screen.findByRole("heading", { name: "页面不存在或已迁移" })).toBeDefined();
  expect(screen.getByText("404")).toBeDefined();
  const home = screen.getByRole("button", { name: "返回控制台首页" });
  expect(home.getAttribute("href")).toBe("/");

  fireEvent.click(home);

  expect(await screen.findByRole("heading", { name: "工作台总览" })).toBeDefined();
  expect(router.state.location.pathname).toBe("/admin/dashboard");
});
