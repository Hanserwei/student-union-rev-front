import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { dashboardStats } from "../../../e2e/fixtures/console-statistics";
import {
  incentiveVisualization,
  listingVisualization,
  regionVisualization,
} from "../src/features/dashboard/components/dashboard-builders";
import { DashboardChart } from "../src/features/dashboard/components/dashboard-chart";

afterEach(cleanup);

it("没有 Canvas 时车库分项只统计互斥的发布状态", () => {
  render(<DashboardChart spec={listingVisualization(dashboardStats.listings).chart} />);

  const rows = within(screen.getByRole("table", { name: "图表数据" })).getAllByRole("rowheader");
  expect(rows.map((row) => row.textContent)).toEqual(["已发布", "草稿", "已下架", "档案总数"]);
  expect(screen.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
    "9",
    "4",
    "2",
    "15",
  ]);
});

it("没有 Canvas 时保留地区类别、系列和零值", () => {
  render(
    <DashboardChart
      spec={
        regionVisualization({
          totalCities: 3,
          enabledCities: 3,
          totalDistricts: 5,
          enabledDistricts: 3,
        }).chart
      }
    />,
  );

  expect(screen.getByRole("row", { name: "城市 · 未启用 0" })).toBeDefined();
  expect(screen.getByRole("row", { name: "行政区 · 未启用 2" })).toBeDefined();
});

it("积分分项和总量在降级表格中仍按原始整数展示", () => {
  const spec = incentiveVisualization({
    ...dashboardStats.incentives,
    totalAvailablePoints: "9007199254740993",
    totalFrozenPoints: 350,
  }).chart;
  render(<DashboardChart spec={spec} />);

  expect(screen.getByRole("row", { name: "可用积分 9007199254740993" })).toBeDefined();
  expect(screen.getByRole("row", { name: "积分总量 9007199254741343" })).toBeDefined();
});

it("没有任何分项时显示该图的空态", () => {
  render(<DashboardChart spec={{ kind: "bar", items: [], emptyText: "暂无统计" }} />);

  expect(screen.getByText("暂无统计")).toBeDefined();
  expect(screen.queryByRole("table")).toBeNull();
});
