import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { rankingRewardsOptions } from "./queries";

export function RewardTiers({ owner }: { owner: string | undefined }): ReactElement {
  const rules = useQuery(rankingRewardsOptions(owner));
  if (rules.isPending) return <ReaderSkeleton />;
  if (rules.isError) return <QueryError error={rules.error} retry={() => void rules.refetch()} />;
  if (!rules.data.length)
    return (
      <BrowseEmpty title="当前没有日榜奖励档位">
        <Button variant="outline" onClick={() => void rules.refetch()}>
          刷新规则
        </Button>
      </BrowseEmpty>
    );
  const tiers = rules.data;
  return (
    <dl className="divide-y divide-border tabular-nums">
      {tiers.map(({ throughRank, rewardPoints }, i) => {
        const from = (tiers[i - 1]?.throughRank ?? 0) + 1;
        const label =
          throughRank == null
            ? "其余有发言参榜者"
            : from === throughRank
              ? `第 ${from} 名`
              : `第 ${from} 至 ${throughRank} 名`;
        return (
          <div
            key={throughRank ?? "remaining"}
            className="flex items-center justify-between gap-3 py-3 text-sm"
          >
            <dt>{label}</dt>
            <dd className="shrink-0 font-semibold text-success">+{rewardPoints} 积分</dd>
          </div>
        );
      })}
    </dl>
  );
}
