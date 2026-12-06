import { Pie } from "@ant-design/plots";
import { theme as antdTheme, Typography } from "antd";
import type { ReactElement } from "react";
import type { ChartTone, DashboardChartSpec } from "./chart-spec";

interface DashboardDonutProps {
  spec: Extract<DashboardChartSpec, { kind: "donut" }>;
  palette: Record<ChartTone, string>;
  height: number;
  plotTheme: "classic" | "classicDark";
}

export function DashboardDonut({
  spec,
  palette,
  height,
  plotTheme,
}: DashboardDonutProps): ReactElement {
  const { token } = antdTheme.useToken();
  const slices = spec.items.flatMap(({ label, tone, value }) => {
    const quantity = BigInt(value);
    return quantity > 0n ? [{ label, tone, quantity: quantity.toString() }] : [];
  });
  if (slices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3" style={{ height }}>
        <div className="flex size-28 flex-col items-center justify-center rounded-full border-[10px] border-[var(--ant-color-fill-secondary)] text-center">
          <span className="text-lg font-semibold leading-tight tabular-nums">
            {spec.centerValue}
          </span>
          <span className="mt-0.5 text-[11px] text-[var(--ant-color-text-tertiary)]">
            {spec.centerLabel}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2">
          {spec.items.map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--ant-color-text-tertiary)]"
            >
              <span
                className="inline-block size-2 rounded-full"
                style={{ backgroundColor: palette[item.tone] }}
              />
              {item.label}
            </span>
          ))}
        </div>
        <Typography.Text type="secondary" className="sr-only">
          {spec.emptyText}
        </Typography.Text>
      </div>
    );
  }

  // BigInteger 分项保留原始十进制文本。统一缩放后才转成浮点权重，避免超大汇总溢出或在提示框中被舍入。
  const digits = Math.max(...slices.map(({ quantity }) => quantity.length));
  const data = slices.map((slice) => ({
    ...slice,
    weight: Number(`${slice.quantity}e-${digits}`),
  }));
  return (
    <div className="w-full" style={{ height }}>
      <Pie
        data={data}
        angleField="weight"
        colorField="label"
        height={height}
        autoFit
        theme={plotTheme}
        radius={0.88}
        innerRadius={0.64}
        scale={{
          color: {
            domain: data.map((item) => item.label),
            range: data.map((item) => palette[item.tone]),
          },
        }}
        label={false}
        legend={{
          color: { position: "bottom", layout: { justifyContent: "center" }, itemMarkerSize: 8 },
        }}
        tooltip={{ title: "label", items: [{ field: "quantity", name: "数量" }] }}
        annotations={[
          {
            type: "text",
            style: {
              text: String(spec.centerValue),
              x: "50%",
              y: "46%",
              textAlign: "center",
              pointerEvents: "none",
              fontSize: 18,
              fontWeight: 600,
              fill: token.colorText,
            },
          },
          {
            type: "text",
            style: {
              text: spec.centerLabel,
              x: "50%",
              y: "58%",
              textAlign: "center",
              pointerEvents: "none",
              fontSize: 11,
              fill: token.colorTextTertiary,
            },
          },
        ]}
      />
    </div>
  );
}
