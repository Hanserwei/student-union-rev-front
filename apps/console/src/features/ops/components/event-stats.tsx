import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { eventStatsOptions } from "../api/events";
import { StatsGrid } from "./stats-grid";

export function EventStats(): ReactElement {
  const stats = useQuery(eventStatsOptions);
  if (stats.isPending) return <Skeleton className="h-20" />;
  if (stats.isError)
    return <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />;
  const s = stats.data;
  return (
    <StatsGrid
      metrics={[
        { label: "未完成投递", value: s.incompleteCount },
        { label: "失败", value: s.failedCount, highlight: true },
        { label: "处理中", value: s.processingCount },
        { label: "停滞超过 5 分钟", value: s.stalePublishedCount, highlight: true },
        { label: "近 24 小时完成", value: s.completedLast24hCount },
      ]}
    />
  );
}
