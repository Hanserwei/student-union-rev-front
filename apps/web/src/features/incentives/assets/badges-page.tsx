import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Medal } from "lucide-react";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useMemberKey } from "../../../lib/member-api";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { badgesOptions, summaryOptions } from "../api/assets";
import { BadgeTile } from "./badge-tile";
import { ProgressBar } from "./progress-bar";

export function BadgesPage(): ReactElement {
  const owner = useMemberKey();
  const summary = useQuery(summaryOptions(owner));
  const badges = useQuery(badgesOptions(owner));
  return (
    <section aria-label="会员徽章" className="grid gap-4">
      <h1 className="sr-only">徽章殿堂</h1>
      {summary.isError ? (
        <QueryError error={summary.error} retry={() => void summary.refetch()} />
      ) : summary.isPending ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : (
        <div className="grid gap-3 rounded-2xl bg-surface-subtle p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm">
              <Medal aria-hidden size={18} className="text-primary" />
              当前信誉{" "}
              <strong className="text-2xl font-semibold tabular-nums">
                {summary.data.reputationScore}
              </strong>
            </p>
            <p className="text-sm tabular-nums text-muted-foreground">
              已解锁 {summary.data.unlockedBadgeCount} / {summary.data.totalBadgeCount} 枚
            </p>
          </div>
          <ProgressBar
            label="已解锁徽章进度"
            value={summary.data.unlockedBadgeCount}
            max={summary.data.totalBadgeCount}
          />
        </div>
      )}
      {badges.isError ? (
        <QueryError error={badges.error} retry={() => void badges.refetch()} />
      ) : badges.isPending ? (
        <ReaderSkeleton />
      ) : badges.data.length ? (
        <ul aria-label="全部徽章" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {badges.data
            .toSorted((a, b) => a.tierLevel - b.tierLevel)
            .map((badge) => (
              <BadgeTile key={badge.code ?? badge.tierLevel} badge={badge} />
            ))}
        </ul>
      ) : (
        <BrowseEmpty title="暂无开放的会员徽章">
          <Link to="/me" className="inline-flex min-h-11 items-center px-3 text-sm text-primary">
            返回会员中心
          </Link>
        </BrowseEmpty>
      )}
    </section>
  );
}
