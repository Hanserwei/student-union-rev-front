import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { useDashboardView } from "../src/features/dashboard/components/dashboard-view-store";
import { dashboardServer } from "./dashboard-fixture";
import { renderRoute } from "./render-route";

dashboardServer();

beforeEach(() => {
  useDashboardView.getState().setAllMode("chart");
});

it("默认展示可视化视图，支持单卡独立切换为数值视图与顶部一键全局切换", async () => {
  await renderRoute("/admin/dashboard");
  const main = within(screen.getByRole("main"));

  const listings = within(await main.findByRole("region", { name: "车库档案" }));
  const regions = within(await main.findByRole("region", { name: "地区站点" }));
  const global = within(main.getByRole("radiogroup", { name: "总览视图切换" }));

  expect(listings.getByRole("radio", { name: "图表", checked: true })).toBeDefined();
  expect(listings.queryByText("已发布专区")).toBeNull();

  fireEvent.click(listings.getByRole("radio", { name: "数值" }));
  expect(await listings.findByText("已发布专区")).toBeDefined();
  expect(regions.getByRole("radio", { name: "图表", checked: true })).toBeDefined();
  expect(global.queryByRole("radio", { checked: true })).toBeNull();

  fireEvent.click(global.getByRole("radio", { name: "图表视图" }));
  expect(main.getAllByRole("radio", { name: "图表", checked: true })).toHaveLength(8);
  expect(global.getByRole("radio", { name: "图表视图", checked: true })).toBeDefined();

  fireEvent.click(global.getByRole("radio", { name: "指标视图" }));
  expect(await regions.findByText("行政区总数")).toBeDefined();
  expect(main.getAllByRole("radio", { name: "数值", checked: true })).toHaveLength(8);
});
