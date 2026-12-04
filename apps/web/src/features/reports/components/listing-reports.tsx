import { formatLocal } from "@student-union/domain";
import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, PenLine } from "lucide-react";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { Pagination } from "../../../lib/pagination";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { ReportBadges } from "./report-badges";
import { ReportRatings } from "./report-ratings";

interface ListingReportsProps {
  displayCode: string;
  page: number;
  size: number;
  onPage: (page: number) => void;
}

export function ListingReports({
  displayCode,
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
    <section aria-labelledby="reports-heading" className="space-y-3 pb-2">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="reports-heading" className="font-semibold">
          公开核验报告
        </h2>
        {reports.data?.totalElements != null && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {reports.data.totalElements} 篇
          </span>
        )}
        <Link
          to="/listings/$displayCode/report/new"
          params={{ displayCode }}
          className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-primary active:bg-accent"
        >
          <PenLine size={16} aria-hidden /> 写体验报告
        </Link>
      </div>
      {reports.isPending ? (
        <div role="status" aria-label="正在加载公开报告" aria-busy="true">
          <Skeleton className="h-28 rounded-xl" />
        </div>
      ) : reports.isError ? (
        <QueryError error={reports.error} retry={() => void reports.refetch()} />
      ) : (
        <>
          {!items.length && (
            <BrowseEmpty title={page ? "本页暂无公开报告" : "此档案暂无公开核验报告"}>
              {page > 0 ? (
                <Button variant="outline" onClick={() => onPage(0)}>
                  回到报告首页
                </Button>
              ) : (
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-primary active:bg-muted"
                >
                  浏览其他档案
                </Link>
              )}
            </BrowseEmpty>
          )}
          {items.map(
            (report) =>
              report.id && (
                <Link
                  key={report.id}
                  to="/reports/$reportId"
                  params={{ reportId: report.id }}
                  className="block space-y-2 rounded-xl border border-border bg-card p-4 active:bg-accent"
                >
                  <ReportBadges pinned={report.pinned} verifiedEvidence={report.verifiedEvidence} />
                  <p className="line-clamp-2 text-[15px] leading-relaxed">
                    {report.experienceSummary || "查看公开报告"}
                  </p>
                  <ReportRatings
                    recommendationRating={report.recommendationRating}
                    valueRating={report.valueRating}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    {report.publishedAt && (
                      <time className="tabular-nums" dateTime={report.publishedAt}>
                        {formatLocal(report.publishedAt, undefined, "yyyy-MM-dd")}
                      </time>
                    )}
                    <ChevronRight className="ml-auto size-4" aria-hidden="true" />
                  </div>
                </Link>
              ),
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
