import type { components } from "@student-union/api-client";
import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { contentStatsOptions } from "../api/queries";

const labels = {
  activeNotices: "生效通知",
  draftAnnouncements: "草稿公告",
  publishedAnnouncements: "已发布公告",
  publishedEntertainments: "已发布娱乐",
  publishedFaqs: "已发布 FAQ",
} satisfies Record<keyof components["schemas"]["AdminContentStats"], string>;
export function ContentStats({ cityCode }: { cityCode: string }): ReactElement {
  const stats = useQuery(contentStatsOptions(cityCode));
  return (
    <section aria-label="内容统计" className="rounded-xl border bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">内容统计 · {cityCode || "全站"}</h2>
        <Button
          size="sm"
          variant="ghost"
          disabled={stats.isFetching}
          onClick={() => void stats.refetch()}
        >
          刷新统计
        </Button>
      </div>
      {stats.isError ? (
        <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
            <div key={key}>
              <dt className="text-xs text-muted-foreground">{labels[key]}</dt>
              <dd className="text-lg font-semibold tabular-nums">
                {stats.isPending ? <Skeleton className="mt-1 h-5 w-10" /> : stats.data[key]}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
