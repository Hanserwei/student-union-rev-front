import { formatLocal } from "@student-union/domain";
import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, MessageSquareText, PenLine } from "lucide-react";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { Pagination } from "../../../lib/pagination";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { ReportBadges } from "./report-badges";
import { ReportRatings } from "./report-ratings";

interface ListingReportsProps {
  displayCode: string;
  showWriteLink: boolean;
  page: number;
  size: number;
  onPage: (page: number) => void;
}

export function ListingReports({
  displayCode,
  showWriteLink,
  page,
  size,
  onPage,
}: ListingReportsProps): ReactElement {
  const city = useCityCode();
  const reports = useQuery(
    publicQuery(city, ["listing-reports", displayCode, page, size], (client, signal) =>
      client.GET("/api/v1/public/listings/{displayCode}/reports", {
        params: { path: { displayCode }, query: { page, size } },
        signal,
      }),
    ),
  );
  const items = reports.data?.items ?? [];
  return (
    <section aria-labelledby="reports-heading" className="space-y-3 border-t border-border/60 pt-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="reports-heading" className="text-base font-semibold">
          公开核验报告
        </h2>
        {reports.data?.totalElements != null && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {reports.data.totalElements} 篇
          </span>
        )}
        {showWriteLink && (
          <Link
            to="/listings/$displayCode/report/new"
            params={{ displayCode }}
            className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary-soft px-3.5 text-[13px] font-medium text-primary-soft-foreground motion-safe:transition-transform motion-safe:active:scale-[0.98]"
          >
            <PenLine size={15} aria-hidden /> 写体验报告
          </Link>
        )}
      </div>
      {reports.isPending ? (
        <div role="status" aria-label="正在加载公开报告" aria-busy="true">
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : reports.isError ? (
        <QueryError error={reports.error} retry={() => void reports.refetch()} />
      ) : (
        <>
          {!items.length ? (
            <div className="grid justify-items-center gap-2 rounded-2xl bg-surface-subtle px-4 py-6 text-center text-sm text-muted-foreground">
              <MessageSquareText aria-hidden size={22} />
              <p>{page ? "本页暂无公开报告" : "此档案暂无公开核验报告"}</p>
              {page > 0 ? (
                <Button variant="ghost" className="rounded-full bg-muted" onClick={() => onPage(0)}>
                  回到报告首页
                </Button>
              ) : (
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center rounded-full px-3 font-medium text-primary active:bg-muted"
                >
                  浏览其他档案
                </Link>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-border/60 rounded-2xl bg-surface-subtle px-4">
              {items.map(
                (report) =>
                  report.id && (
                    <li key={report.id}>
                      <Link
                        to="/reports/$reportId"
                        params={{ reportId: report.id }}
                        className="-mx-4 block space-y-2.5 rounded-2xl px-4 py-4 hover:bg-muted active:bg-accent motion-safe:transition-colors"
                      >
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground empty:hidden">
                          <ReportBadges
                            pinned={report.pinned}
                            verifiedEvidence={report.verifiedEvidence}
                          />
                          {report.publishedAt && (
                            <time className="tabular-nums" dateTime={report.publishedAt}>
                              {formatLocal(report.publishedAt, undefined, "yyyy-MM-dd")}
                            </time>
                          )}
                        </div>
                        <p className="line-clamp-2 text-[15px] leading-relaxed">
                          {report.experienceSummary?.trim() || "查看公开报告"}
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <ReportRatings
                            recommendationRating={report.recommendationRating}
                            valueRating={report.valueRating}
                          />
                          <ChevronRight
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden
                          />
                        </div>
                      </Link>
                    </li>
                  ),
              )}
            </ul>
          )}
          <Pagination
            page={page}
            size={size}
            total={reports.data.totalElements ?? 0}
            onPage={onPage}
          />
        </>
      )}
    </section>
  );
}
