import { Card } from "@student-union/ui";
import type { ReactElement } from "react";

interface Metric {
  label: string;
  value: number;
  highlight?: boolean;
}
export function StatsGrid({ metrics }: { metrics: readonly Metric[] }): ReactElement {
  return (
    <dl className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
      {metrics.map(({ label, value, highlight }) => (
        <Card key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd
            className={`text-lg font-semibold tabular-nums ${highlight && value > 0 ? "text-destructive" : ""}`}
          >
            {value}
          </dd>
        </Card>
      ))}
    </dl>
  );
}
