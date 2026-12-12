import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { lazy, type ReactElement, Suspense } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { rankingDate, settlement } from "./format";
import { weeklyRankingOptions } from "./queries";

const WeeklyTrend = lazy(async () => ({ default: (await import("./weekly-trend")).WeeklyTrend }));

export function WeeklyRanking({ owner }: { owner: string | undefined }): ReactElement {
  const weekly = useQuery(weeklyRankingOptions(owner));
  if (weekly.isPending) return <ReaderSkeleton />;
  if (weekly.isError)
    return <QueryError error={weekly.error} retry={() => void weekly.refetch()} />;
  const days = weekly.data.toSorted((a, b) => (a.statDate ?? "").localeCompare(b.statDate ?? ""));
  return (
    <section aria-label="我的近七日" className="mt-3 grid min-w-0 grid-cols-1 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">我的近七日</h2>
        {days.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
            累计发言{" "}
            <strong className="text-lg font-semibold text-primary">
              {days.reduce((total, day) => total + day.messageCount, 0)}
            </strong>{" "}
            条
          </p>
        )}
      </div>
      {days.length ? (
        <>
          <Suspense fallback={<Skeleton aria-label="正在加载趋势图" className="h-48 w-full" />}>
            <WeeklyTrend days={days} />
          </Suspense>
          <ul
            aria-label="七日发言明细"
            className="divide-y divide-border/75 rounded-2xl bg-surface-subtle px-4 text-sm tabular-nums"
          >
            {days.toReversed().map((day) => {
              const state = settlement(day);
              return (
                <li
                  key={day.statDate}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"
                >
                  <time dateTime={day.statDate} className="font-medium">
                    {rankingDate(day.statDate, "MM-dd")}
                  </time>
                  <span className="mr-auto text-xs text-muted-foreground">
                    {day.messageCount} 条发言
                  </span>
                  {day.settlementStatus === "UNSETTLED" && day.rankPosition != null && (
                    <span className="text-xs text-muted-foreground">
                      暂列第 {day.rankPosition} 名
                    </span>
                  )}
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${state.className}`}>
                    {state.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <BrowseEmpty title="暂无近七日发言记录">
          <Button variant="outline" onClick={() => void weekly.refetch()}>
            刷新走势
          </Button>
        </BrowseEmpty>
      )}
    </section>
  );
}
