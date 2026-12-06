import { Bar, Column } from "@ant-design/plots";
import { theme as antdTheme } from "antd";
import type { ReactElement } from "react";
import { useAppearance } from "../../../lib/appearance";
import { ChartDataTable } from "./chart-data-table";
import type { ChartTone, DashboardChartSpec, StackedColumnDatum } from "./chart-spec";
import { DashboardDonut } from "./dashboard-donut";

const CHART_HEIGHT = 188;

function resolvePalette(
  token: ReturnType<typeof antdTheme.useToken>["token"],
): Record<ChartTone, string> {
  return {
    primary: token.colorPrimary,
    success: token.colorSuccess,
    warning: token.colorWarning,
    error: token.colorError,
    // Ant Design 默认主题中 colorInfo 与 colorPrimary 同为品牌蓝，图表第二维度采用官方 cyan 色阶以清晰区分。
    info: token.cyan,
    muted: token.colorTextQuaternary,
  };
}

function integerYScale(maxVal: number): {
  domainMin: number;
  domainMax?: number;
  nice?: boolean;
  tickCount: number;
} {
  if (maxVal <= 4) {
    return { domainMin: 0, domainMax: 4, tickCount: 5 };
  }
  return { domainMin: 0, nice: true, tickCount: 4 };
}

function formatIntegerTick(value: number): string {
  return Number.isInteger(value) ? String(value) : "";
}

const hasCanvas2D = (() => {
  if (typeof document === "undefined" || typeof CanvasRenderingContext2D === "undefined")
    return false;
  try {
    return Boolean(document.createElement("canvas").getContext?.("2d"));
  } catch {
    return false;
  }
})();

/**
 * 基于 Ant Design 官方 `@ant-design/plots`（AntV G2 v5）渲染工作台可视化图表，
 * 并与控制台亮暗主题和语义色 Token 保持自动同步。
 */
export function DashboardChart({ spec }: { spec: DashboardChartSpec }): ReactElement {
  const { token } = antdTheme.useToken();
  const appearance = useAppearance((state) => state.theme);
  const palette = resolvePalette(token);
  const plotTheme = appearance === "dark" ? "classicDark" : "classic";

  if (!hasCanvas2D || spec.items.length === 0) return <ChartDataTable spec={spec} />;

  if (spec.kind === "donut") {
    // 未收到全部分项时，总量与占比均未知，仍可核对已返回的数值。
    if (spec.centerValue === null) return <ChartDataTable spec={spec} />;
    return (
      <DashboardDonut spec={spec} palette={palette} plotTheme={plotTheme} height={CHART_HEIGHT} />
    );
  }

  if (spec.kind === "stacked-column") {
    const totals = new Map<string, number>();
    const seriesMap = new Map<string, ChartTone>();
    for (const item of spec.items) {
      totals.set(item.category, (totals.get(item.category) ?? 0) + item.value);
      if (!seriesMap.has(item.series)) seriesMap.set(item.series, item.tone);
    }
    const domain = Array.from(seriesMap.keys());
    const range = Array.from(seriesMap.values(), (tone) => palette[tone]);
    return (
      <div className="w-full" style={{ height: CHART_HEIGHT }}>
        <Column
          data={spec.items}
          xField="category"
          yField="value"
          colorField="series"
          stack
          tooltip={{
            title: "category",
            items: [(item: StackedColumnDatum) => ({ name: item.series, value: item.value })],
          }}
          height={CHART_HEIGHT}
          autoFit
          theme={plotTheme}
          scale={{
            color: { domain, range },
            y: integerYScale(Math.max(0, ...totals.values())),
          }}
          style={{ maxWidth: 36, radiusTopLeft: 4, radiusTopRight: 4 }}
          axis={{
            x: { title: false, tick: false },
            y: { title: false, labelFormatter: formatIntegerTick },
          }}
          legend={{
            color: {
              position: "bottom",
              layout: { justifyContent: "center" },
              itemMarkerSize: 8,
            },
          }}
        />
      </div>
    );
  }

  const horizontal = spec.kind === "bar";
  const Plot = horizontal ? Bar : Column;
  const maxValue = Math.max(0, ...spec.items.map((item) => item.value));
  const domain = spec.items.map((item) => item.label);
  const range = spec.items.map((item) => palette[item.tone]);
  return (
    <div className="w-full" style={{ height: CHART_HEIGHT }}>
      <Plot
        data={spec.items}
        xField="label"
        yField="value"
        colorField="label"
        height={CHART_HEIGHT}
        autoFit
        theme={plotTheme}
        legend={false}
        scale={{ color: { domain, range }, y: integerYScale(maxValue) }}
        style={{ maxWidth: horizontal ? 18 : 26, radiusTopLeft: 4, radiusTopRight: 4 }}
        axis={{
          x: {
            title: false,
            tick: false,
            labelAutoHide: false,
            ...(!horizontal && { labelAutoRotate: false }),
          },
          y: { title: false, labelFormatter: formatIntegerTick },
        }}
        tooltip={{ title: "label", items: [{ field: "value", name: "数量" }] }}
      />
    </div>
  );
}
