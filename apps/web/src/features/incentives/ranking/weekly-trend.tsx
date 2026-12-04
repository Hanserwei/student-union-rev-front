import type { components } from "@student-union/api-client";
import type { ReactElement } from "react";
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "../../../lib/chart-container";
import { rankingDate, settlement } from "./format";

export function WeeklyTrend({
  days,
}: {
  days: components["schemas"]["DailyRankingView"][];
}): ReactElement {
  return (
    <ChartContainer label="七日发言趋势图">
      <LineChart data={days} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis
          dataKey="statDate"
          tickFormatter={(value: string) => rankingDate(value, "MM-dd")}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          minTickGap={4}
        />
        <YAxis
          allowDecimals={false}
          width={30}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
        />
        <Tooltip
          cursor={{ stroke: "var(--border)" }}
          content={({ active, label }) => {
            const day = active && days.find((item) => item.statDate === label);
            if (!day) return null;
            return (
              <div
                role="tooltip"
                className="grid gap-1 rounded-lg border border-border bg-popover p-2.5 text-xs text-popover-foreground shadow-sm"
              >
                <strong>{rankingDate(day.statDate)} · UTC</strong>
                <span>发言 {day.messageCount} 条</span>
                <span>
                  {day.rankPosition == null ? "暂无名次" : `名次：第 ${day.rankPosition} 名`}
                </span>
                <span>{settlement(day).label}</span>
              </div>
            );
          }}
        />
        <Line
          name="发言数"
          type="linear"
          dataKey="messageCount"
          stroke="var(--primary)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--card)", strokeWidth: 2 }}
          activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--card)" }}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}
