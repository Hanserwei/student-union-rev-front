import { Typography } from "antd";
import type { ReactElement } from "react";
import type { DashboardChartSpec } from "./chart-spec";

/** Canvas 不可用时，以可读表格呈现与图表相同的分项和精确值。 */
export function ChartDataTable({ spec }: { spec: DashboardChartSpec }): ReactElement {
  const rows =
    spec.kind === "stacked-column"
      ? spec.items.map(({ category, series, value }) => ({
          label: `${category} · ${series}`,
          value,
        }))
      : spec.items;
  if (rows.length === 0)
    return <Typography.Text type="secondary">{spec.emptyText}</Typography.Text>;
  return (
    <table aria-label="图表数据" className="w-full text-sm tabular-nums">
      <thead className="sr-only">
        <tr>
          <th scope="col">分项</th>
          <th scope="col">数值</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, value }) => (
          <tr key={label}>
            <th scope="row" className="py-1 text-start font-normal">
              {label}
            </th>
            <td className="text-end wrap-anywhere">{value}</td>
          </tr>
        ))}
      </tbody>
      {spec.kind === "donut" && (
        <tfoot>
          <tr>
            <th scope="row" className="pt-1 text-start">
              {spec.centerLabel}
            </th>
            <td className="pt-1 text-end wrap-anywhere">{spec.centerValue ?? "未提供"}</td>
          </tr>
        </tfoot>
      )}
    </table>
  );
}
