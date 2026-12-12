import type { components } from "@student-union/api-client";
import { type ReactElement, useId } from "react";
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "../../../lib/chart-container";
import { rankingDate, settlement } from "./format";

const axisTick = { fill: "var(--muted-foreground)", fontSize: 11 };

export function WeeklyTrend({
  days,
}: {
  days: components["schemas"]["DailyRankingView"][];
}): ReactElement {
  const fillId = useId();
  return (
    <ChartContainer label="七日发言趋势图">
      <AreaChart data={days} margin={{ top: 12, right: 18, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.24} />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
        <XAxis
          dataKey="statDate"
          tickFormatter={(value: string) => rankingDate(value, "MM-dd")}
          axisLine={false}
          tickLine={false}
          tick={axisTick}
          tickMargin={9}
          minTickGap={5}
        />
        <YAxis
          allowDecimals={false}
          width="auto"
          axisLine={false}
          tickLine={false}
          tick={axisTick}
          tickMargin={10}
        />
        <Tooltip
          isAnimationActive={false}
          cursor={{ stroke: "var(--primary)", strokeDasharray: "3 4" }}
          content={({ active, label }) => {
            const day = active && days.find((item) => item.statDate === label);
            if (!day) return null;
            const state = settlement(day);
            return (
              <div
                role="tooltip"
                className="grid gap-1.5 rounded-lg bg-popover p-3 text-xs text-popover-foreground tabular-nums shadow-float ring-1 ring-highlight"
              >
                <strong>{rankingDate(day.statDate)} · UTC</strong>
                <span className="text-sm font-semibold text-primary">
                  发言 {day.messageCount} 条
                </span>
                <span>
                  {day.rankPosition == null ? "暂无名次" : `名次：第 ${day.rankPosition} 名`}
                </span>
                <span className={`w-fit rounded-full px-2 py-1 ${state.className}`}>
                  {state.label}
                </span>
              </div>
            );
          }}
        />
        <Area
          name="发言数"
          type="monotone"
          dataKey="messageCount"
          stroke="var(--primary)"
          strokeWidth={2.5}
          fill={`url(#${fillId})`}
          fillOpacity={1}
          dot={{ r: 3.5, fill: "var(--background)", stroke: "var(--primary)", strokeWidth: 2 }}
          activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--background)", strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
