import type { ReactElement } from "react";
import { ResponsiveContainer } from "recharts";

export function ChartContainer({
  label,
  children,
}: {
  label: string;
  children: ReactElement;
}): ReactElement {
  return (
    <figure
      data-slot="chart"
      aria-label={label}
      className="h-48 w-full min-w-0 text-xs tabular-nums"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 300, height: 192 }}
      >
        {children}
      </ResponsiveContainer>
    </figure>
  );
}
