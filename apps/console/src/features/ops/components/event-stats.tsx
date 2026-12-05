import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { eventStatsOptions } from "../api/events";
import { StatsGrid } from "./stats-grid";

export function EventStats(): ReactElement {
  const stats = useQuery(eventStatsOptions);
  if (stats.isError)
    return <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />;
  const s = stats.data;
  return (
    <StatsGrid
      loading={stats.isPending}
      metrics={[
        { label: "未完成投递", value: s?.incompleteCount ?? 0 },
        { label: "失败", value: s?.failedCount ?? 0, highlight: true },
        { label: "处理中", value: s?.processingCount ?? 0 },
        { label: "停滞超过 5 分钟", value: s?.stalePublishedCount ?? 0, highlight: true },
        { label: "近 24 小时完成", value: s?.completedLast24hCount ?? 0 },
      ]}
    />
  );
}
