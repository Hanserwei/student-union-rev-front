import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { QueryError } from "../../../lib/query-error";
import { memberKey, meQueryOptions } from "../../identity";
import { summaryOptions } from "../api/assets";
import { BadgeIcon } from "./badge-icon";
import { ProgressBar } from "./progress-bar";

export function MemberAssetCard(): ReactElement {
  const account = useQuery(meQueryOptions()).data;
  const summary = useQuery(summaryOptions(memberKey(account)));
  if (summary.isError)
    return (
      <div className="text-foreground">
        <QueryError error={summary.error} retry={() => void summary.refetch()} />
      </div>
    );
  if (summary.isPending)
    return <Skeleton aria-label="正在加载会员资产" className="h-32 bg-media-scrim-foreground/10" />;
  const { availablePoints, frozenPoints, totalPoints, reputationScore, currentBadge, nextBadge } =
    summary.data;
  return (
    <section aria-label="积分与信誉资产" className="grid min-w-0 gap-3 text-xs tabular-nums">
      <dl className="grid grid-cols-[1.4fr_1fr_1fr] items-start gap-2">
        {(
          [
            ["可用积分", availablePoints],
            ["收藏", account?.favoriteCount],
            ["当前信誉", reputationScore],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="group min-w-0">
            <dt className="text-media-scrim-foreground/80">{label}</dt>
            <dd className="mt-1 text-2xl leading-9 font-semibold tracking-tight wrap-anywhere group-first:text-3xl">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="-mt-2 flex flex-wrap gap-x-3 text-media-scrim-foreground/80">
        <span>
          总积分 <span>{totalPoints}</span>
        </span>
        <span>
          冻结积分 <span>{frozenPoints}</span>
        </span>
      </p>
      <div className="grid min-w-0 gap-2 border-t border-media-scrim-foreground/15 pt-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          {currentBadge && (
            <span className="inline-flex min-w-0 items-center gap-1 font-semibold text-warning-soft dark:text-warning-soft-foreground">
              <BadgeIcon iconKey={currentBadge.iconKey} />
              <span className="truncate">{currentBadge.name || "当前徽章"}</span>
            </span>
          )}
          {nextBadge ? (
            <>
              <span className="min-w-0 truncate text-media-scrim-foreground/80">
                下一枚徽章 · {nextBadge.name || "待解锁"}
              </span>
              <span className="ml-auto">还需 {nextBadge.remainingReputation} 点信誉</span>
            </>
          ) : (
            <span className="ml-auto text-media-scrim-foreground/80">
              {summary.data.totalBadgeCount === 0 ? "暂未开放会员徽章" : "已解锁最高等级徽章"}
            </span>
          )}
        </div>
        {nextBadge && (
          <ProgressBar
            label="下一枚徽章解锁进度"
            value={nextBadge.requiredReputation - nextBadge.remainingReputation}
            max={nextBadge.requiredReputation}
            tone="metal"
          />
        )}
      </div>
    </section>
  );
}
