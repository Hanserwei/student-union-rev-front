import type { components } from "@student-union/api-client";
import { formatLocal, reportReviewLabels } from "@student-union/domain";
import { Badge } from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronRight, Images, UserRound, UserRoundMinus } from "lucide-react";
import type { ReactElement } from "react";
import { setCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { ReportRatings } from "../components/report-ratings";

const reviewVariants = {
  PENDING_REVIEW: "warning",
  APPROVED: "success",
  REJECTED: "destructive",
} as const;

export function PersonalReportCard({
  report,
}: {
  report: components["schemas"]["PersonalReport"];
}): ReactElement {
  const listing = report.listing;
  const Attribution = report.anonymous ? UserRoundMinus : UserRound;
  function selectCity(): void {
    if (listing?.cityCode) setCityCode(listing.cityCode);
  }
  return (
    <article className="grid min-w-0 gap-3.5 rounded-2xl bg-surface-subtle p-4 wrap-anywhere">
      <div className="flex flex-wrap items-center gap-2">
        {report.reviewStatus && (
          <Badge variant={reviewVariants[report.reviewStatus]}>
            {reportReviewLabels[report.reviewStatus]}
          </Badge>
        )}
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Attribution aria-hidden size={14} />
          {report.anonymous ? "匿名发布" : "昵称署名"}
        </span>
        <span className="ml-auto inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
          <Images aria-hidden size={14} />
          凭证 {report.evidenceCount} 张
        </span>
      </div>
      {listing?.displayCode && (
        <Link
          to="/listings/$displayCode"
          params={{ displayCode: listing.displayCode }}
          onClick={selectCity}
          className="flex min-h-12 min-w-0 items-center gap-3 rounded-xl hover:bg-muted active:bg-accent motion-safe:transition-colors"
        >
          <CoverImage
            className="size-12 rounded-lg"
            backdrop="rose"
            src={listing.coverThumbnailUrl}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-semibold">{listing.stageName}</span>
            <span className="block truncate font-mono text-xs tabular-nums text-muted-foreground">
              {listing.displayCode}
            </span>
          </span>
          <ChevronRight className="shrink-0 text-muted-foreground" size={16} aria-hidden />
        </Link>
      )}
      {report.experienceSummary && (
        <p className="line-clamp-3 text-[15px] leading-relaxed">{report.experienceSummary}</p>
      )}
      <ReportRatings
        valueRating={report.valueRating}
        recommendationRating={report.recommendationRating}
      />
      {report.reviewStatus === "REJECTED" && report.rejectionReason && (
        <p className="rounded-lg bg-destructive-soft p-3 text-sm text-destructive-soft-foreground">
          <strong>驳回原因</strong>　{report.rejectionReason}
        </p>
      )}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
        <div className="grid gap-1 text-xs tabular-nums text-muted-foreground">
          {report.createdAt && (
            <time dateTime={report.createdAt}>
              提交于 {formatLocal(report.createdAt, undefined, "yyyy-MM-dd HH:mm")}
            </time>
          )}
          {report.publishedAt && (
            <time dateTime={report.publishedAt}>
              发布于 {formatLocal(report.publishedAt, undefined, "yyyy-MM-dd HH:mm")}
            </time>
          )}
        </div>
        {report.reviewStatus === "APPROVED" && report.reportId && (
          <Link
            to="/reports/$reportId"
            params={{ reportId: report.reportId }}
            onClick={selectCity}
            className="inline-flex min-h-11 items-center gap-1 rounded-full bg-card px-3 text-[13px] font-medium text-primary hover:bg-muted active:bg-accent"
          >
            阅读公开报告
            <ArrowUpRight aria-hidden size={15} />
          </Link>
        )}
      </footer>
    </article>
  );
}
