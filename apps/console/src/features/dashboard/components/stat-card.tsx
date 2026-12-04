import { Button, Card, Skeleton } from "@student-union/ui";
import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { type ReactElement, useId } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";

interface Metric {
  label: string;
  value: number | string | null | undefined;
  warning?: boolean;
}
interface StatCardProps<T> {
  title: string;
  to:
    | "/admin/regions"
    | "/admin/listings"
    | "/admin/content/announcements"
    | "/admin/users"
    | "/admin/incentives/rankings"
    | "/admin/auctions"
    | "/admin/ops/media"
    | "/admin/ops/events";
  cityCode?: string;
  query: UseQueryResult<T>;
  metrics: (data: NonNullable<T>) => Metric[];
}

export function StatCard<T>({
  title,
  to,
  cityCode,
  query,
  metrics,
}: StatCardProps<T>): ReactElement {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="min-w-0">
      <Card className="h-full space-y-3">
        <header className="flex items-center justify-between gap-3 border-b border-border pb-2">
          <h2 id={titleId}>
            <Link
              to={to}
              search={cityCode ? { cityCode } : {}}
              className="group flex items-center gap-1.5 font-semibold hover:text-primary"
            >
              {title}
              <ArrowUpRight
                aria-hidden="true"
                size={15}
                className="text-muted-foreground group-hover:text-primary"
              />
            </Link>
          </h2>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`刷新${title}`}
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw size={15} aria-hidden="true" />
          </Button>
        </header>
        {query.isError ? (
          <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />
        ) : query.isPending ? (
          <Skeleton className="h-28" />
        ) : query.data == null ? (
          <p className="text-sm text-muted-foreground">暂无统计数据</p>
        ) : (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-3">
            {metrics(query.data).map(({ label, value, warning }, index) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd
                  className={`wrap-anywhere tabular-nums ${index < 2 ? "text-lg" : "text-sm"} ${warning ? "font-semibold text-warning" : "font-medium"}`}
                >
                  {typeof value === "number" ? value.toLocaleString("zh-CN") : (value ?? "未提供")}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Card>
    </section>
  );
}
