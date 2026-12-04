import { Badge, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useMemberKey } from "../../../lib/member-api";
import { QueryError } from "../../../lib/query-error";
import { summaryOptions } from "../api/assets";
import { BadgeIcon } from "./badge-icon";
import { ProgressBar } from "./progress-bar";

export function MemberAssetCard(): ReactElement {
  const summary = useQuery(summaryOptions(useMemberKey()));
  if (summary.isError)
    return <QueryError error={summary.error} retry={() => void summary.refetch()} />;
  if (summary.isPending)
    return <Skeleton aria-label="正在加载会员资产" className="h-44 rounded-xl" />;
  const { availablePoints, frozenPoints, totalPoints, reputationScore, currentBadge, nextBadge } =
    summary.data;
  return (
    <section
      aria-label="积分与信誉资产"
      className="min-w-0 space-y-3 rounded-xl border border-border bg-linear-to-br from-card via-card to-primary/5 p-4"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <dl className="min-w-0">
          <dt className="text-xs text-muted-foreground">可用积分</dt>
          <dd className="mt-0.5 break-all text-2xl font-semibold tracking-tight tabular-nums">
            {availablePoints}
          </dd>
        </dl>
        {currentBadge && (
          <Badge variant="secondary" className="max-w-full bg-primary/10 text-primary">
            <BadgeIcon iconKey={currentBadge.iconKey} className="size-3.5 shrink-0" />
            <span className="truncate">{currentBadge.name || "当前徽章"}</span>
          </Badge>
        )}
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {(
          [
            ["冻结积分", frozenPoints],
            ["总积分", totalPoints],
            ["当前信誉", reputationScore],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 break-all text-base font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        {nextBadge ? (
          <>
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 wrap-anywhere">
                下一枚徽章 · {nextBadge.name || "待解锁"}
              </span>
              <span className="tabular-nums">还需 {nextBadge.remainingReputation} 点信誉</span>
            </div>
            <ProgressBar
              label="下一枚徽章解锁进度"
              value={nextBadge.requiredReputation - nextBadge.remainingReputation}
              max={nextBadge.requiredReputation}
            />
          </>
        ) : (
          <p>{summary.data.totalBadgeCount === 0 ? "暂未开放会员徽章" : "已解锁最高等级徽章"}</p>
        )}
      </div>
    </section>
  );
}
