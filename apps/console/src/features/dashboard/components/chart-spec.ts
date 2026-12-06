export const dashboardCardIds = [
  "regions",
  "listings",
  "content",
  "users",
  "incentives",
  "auctions",
  "media",
  "events",
] as const;

export type DashboardCardId = (typeof dashboardCardIds)[number];

export type DashboardViewMode = "chart" | "metrics";

export type ChartTone = "primary" | "success" | "warning" | "error" | "info" | "muted";

export interface StatMetric {
  label: string;
  value: number | string | null | undefined;
  warning?: boolean;
}

export interface ChartDatum<Value extends number | string = number> {
  label: string;
  value: Value;
  tone: ChartTone;
}

export interface StackedColumnDatum {
  category: string;
  series: string;
  value: number;
  tone: ChartTone;
}

export type DashboardChartSpec =
  | {
      kind: "donut";
      centerLabel: string;
      centerValue: string | number | null;
      emptyText: string;
      items: ChartDatum<number | string>[];
    }
  | {
      kind: "bar";
      emptyText: string;
      items: ChartDatum[];
    }
  | {
      kind: "column";
      emptyText: string;
      items: ChartDatum[];
    }
  | {
      kind: "stacked-column";
      emptyText: string;
      items: StackedColumnDatum[];
    };

export interface CardVisualization {
  summary: StatMetric[];
  chart: DashboardChartSpec;
}
