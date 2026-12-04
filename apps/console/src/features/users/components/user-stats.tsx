import { Card, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { userStatsOptions } from "../api/queries";

export function UserStats(): ReactElement {
  const query = useQuery(userStatsOptions);
  if (query.isPending) return <Skeleton className="h-20" />;
  if (query.isError)
    return <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />;
  const s = query.data;
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
      {Object.entries({
        总用户: s.totalUsers,
        活跃: s.activeUsers,
        停用: s.suspendedUsers,
        管理员: s.adminCount,
        审核员: s.reviewerCount,
        "Telegram 已绑定": s.telegramBoundUsers,
        "近 24 小时注册": s.newUsersLast24h,
        有效邀请: s.qualifiedReferrals,
        待绑定邀请: s.pendingReferrals,
      }).map(([label, count]) => (
        <Card key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-lg font-semibold tabular-nums">{count}</dd>
        </Card>
      ))}
    </dl>
  );
}
