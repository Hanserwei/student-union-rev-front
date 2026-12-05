import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { mediaStatsOptions } from "../api/media";
import { StatsGrid } from "./stats-grid";

export function MediaStats({ cityCode }: { cityCode?: string | undefined }): ReactElement {
  const stats = useQuery(mediaStatsOptions(cityCode));
  if (stats.isError)
    return <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />;
  const s = stats.data;
  return (
    <StatsGrid
      loading={stats.isPending}
      metrics={[
        { label: "等待处理", value: s?.pendingJobCount ?? 0 },
        { label: "处理中", value: s?.processingJobCount ?? 0 },
        { label: "失败任务", value: s?.failedJobCount ?? 0, highlight: true },
        { label: "过期待销毁", value: s?.expiredPendingPurgeCount ?? 0, highlight: true },
        { label: "孤立待销毁", value: s?.orphanPendingPurgeCount ?? 0, highlight: true },
        { label: "近 24 小时拒绝访问", value: s?.deniedAccessLast24hCount ?? 0, highlight: true },
      ]}
    />
  );
}
