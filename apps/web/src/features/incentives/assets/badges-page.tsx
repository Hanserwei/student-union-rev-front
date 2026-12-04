import { Badge } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useMemberKey } from "../../../lib/member-api";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { badgesOptions, summaryOptions } from "../api/assets";
import { BadgeIcon } from "./badge-icon";
import { ProgressBar } from "./progress-bar";

export function BadgesPage(): ReactElement {
  const owner = useMemberKey();
  const summary = useQuery(summaryOptions(owner));
  const badges = useQuery(badgesOptions(owner));
  return (
    <section aria-label="会员徽章" className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight">徽章殿堂</h1>
      {summary.isError ? (
        <QueryError error={summary.error} retry={() => void summary.refetch()} />
      ) : summary.isPending ? (
        <ReaderSkeleton />
      ) : (
        <div className="grid gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm">
              当前信誉{" "}
              <strong className="text-lg tabular-nums">{summary.data.reputationScore}</strong>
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
        <ul aria-label="全部徽章" className="grid gap-3 sm:grid-cols-2">
          {badges.data
            .toSorted((a, b) => a.tierLevel - b.tierLevel)
            .map((badge) => (
              <li
                key={badge.code ?? badge.tierLevel}
                className="grid content-start gap-2 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <div
                    className={`grid size-10 shrink-0 place-items-center rounded-lg ${badge.unlocked ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                  >
                    <BadgeIcon iconKey={badge.iconKey} className="size-5" />
                  </div>
                  <h2 className="min-w-0 flex-1 wrap-anywhere text-base font-semibold">
                    {badge.name || badge.code || "会员徽章"}
                  </h2>
                  <Badge variant={badge.unlocked ? "secondary" : "outline"} className="shrink-0">
                    {badge.unlocked ? "已解锁" : "未解锁"}
                  </Badge>
                </div>
                {badge.description && (
                  <p className="wrap-anywhere text-sm text-muted-foreground">{badge.description}</p>
                )}
                <p className="text-xs tabular-nums text-muted-foreground">
                  所需信誉 {badge.requiredReputation} · 还需 {badge.remainingReputation}
                </p>
              </li>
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
