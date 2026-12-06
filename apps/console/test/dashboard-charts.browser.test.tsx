import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { dashboardStats } from "../../../e2e/fixtures/console-statistics";
import {
  incentiveVisualization,
  listingVisualization,
  regionVisualization,
} from "../src/features/dashboard/components/dashboard-builders";
import { DashboardChart } from "../src/features/dashboard/components/dashboard-chart";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("在真实浏览器中使用 @ant-design/plots 渲染环形图与堆叠柱状图 Canvas", async () => {
  const { container } = render(
    <div style={{ width: 380 }}>
      <DashboardChart spec={listingVisualization(dashboardStats.listings).chart} />
      <DashboardChart spec={regionVisualization(dashboardStats.regions).chart} />
    </div>,
  );

  await waitFor(() => {
    const canvases = container.querySelectorAll("canvas");
    expect(canvases.length).toBeGreaterThanOrEqual(2);
    for (const canvas of canvases) {
      expect(canvas.width).toBeGreaterThan(0);
      expect(canvas.height).toBeGreaterThan(0);
    }
  });
  expect(screen.queryByRole("table", { name: "图表数据" })).toBeNull();
});

it("堆叠图的纵轴覆盖启用和未启用行政区之和", async () => {
  const labels = vi.spyOn(CanvasRenderingContext2D.prototype, "fillText");
  const spec = regionVisualization({
    enabledCities: 3,
    totalCities: 6,
    enabledDistricts: 3,
    totalDistricts: 7,
  }).chart;
  render(
    <div style={{ width: 380 }}>
      <DashboardChart spec={spec} />
    </div>,
  );

  await waitFor(() => {
    const ticks = labels.mock.calls.map(([text]) => Number(text)).filter(Number.isFinite);
    expect(Math.max(...ticks)).toBeGreaterThanOrEqual(7);
  });
});

it("悬停两个积分扇区分别显示各自的精确整数", async () => {
  const amounts = { 可用积分: "9007199254740993", 冻结积分: "9007199254740995" };
  const spec = incentiveVisualization({
    ...dashboardStats.incentives,
    totalAvailablePoints: amounts.可用积分,
    totalFrozenPoints: amounts.冻结积分,
  }).chart;
  const { container } = render(
    <div style={{ width: 380 }}>
      <DashboardChart spec={spec} />
    </div>,
  );
  // 两笔积分各占半环，分别在圆心两侧悬停，核对用户看到的提示而非绘图配置。
  for (const [x, label] of [
    [150, "可用积分"],
    [230, "冻结积分"],
  ] as const) {
    await waitFor(
      async () => {
        const canvas = container.querySelector("canvas");
        if (!canvas) throw new Error("等待积分图表");
        await userEvent.hover(canvas, { position: { x, y: 55 } });
        expect(screen.getByText(label)).toBeDefined();
        expect(screen.getByText(amounts[label])).toBeDefined();
      },
      { timeout: 4000 },
    );
  }
});
