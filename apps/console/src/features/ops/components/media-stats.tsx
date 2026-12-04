import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { mediaStatsOptions } from "../api/media";
import { StatsGrid } from "./stats-grid";

export function MediaStats({ cityCode }: { cityCode?: string | undefined }): ReactElement {
  const stats = useQuery(mediaStatsOptions(cityCode));
  if (stats.isPending) return <Skeleton className="h-20" />;
  if (stats.isError)
    return <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />;
  const s = stats.data;
  return (
    <StatsGrid
      metrics={[
        { label: "等待处理", value: s.pendingJobCount },
        { label: "处理中", value: s.processingJobCount },
        { label: "失败任务", value: s.failedJobCount, highlight: true },
        { label: "过期待销毁", value: s.expiredPendingPurgeCount, highlight: true },
        { label: "孤立待销毁", value: s.orphanPendingPurgeCount, highlight: true },
        { label: "近 24 小时拒绝访问", value: s.deniedAccessLast24hCount, highlight: true },
      ]}
    />
  );
}
