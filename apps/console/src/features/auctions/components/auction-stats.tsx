import { Card, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { auctionStatsOptions } from "../api/queries";

export function AuctionStats(): ReactElement {
  const query = useQuery(auctionStatsOptions);
  if (query.isPending) return <Skeleton className="h-20" />;
  if (query.isError)
    return <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />;
  const stats = query.data;
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      {Object.entries({
        到期待交割: stats.duePendingSettlementCount,
        冻结总积分: stats.totalHeldPoints,
        待上架: stats.scheduledCount,
        开放竞拍: stats.activeOpenCount,
        已交割: stats.settledCount,
        已取消: stats.cancelledCount,
      }).map(([label, count]) => (
        <Card key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd
            className={
              label === "到期待交割" && count
                ? "wrap-anywhere font-semibold text-lg text-warning"
                : "wrap-anywhere font-semibold text-lg"
            }
          >
            {count ?? "未提供"}
          </dd>
        </Card>
      ))}
    </dl>
  );
}
