import type { components } from "@student-union/api-client";
import { formatLocal, reportReviewLabels } from "@student-union/domain";
import { Badge, Card } from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { setCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { ReportRatings } from "../components/report-ratings";

const reviewStyles = {
  PENDING_REVIEW: "bg-warning text-warning-foreground",
  APPROVED: "bg-success/15 text-success",
  REJECTED: "bg-destructive/10 text-destructive",
};

export function PersonalReportCard({
  report,
}: {
  report: components["schemas"]["PersonalReport"];
}): ReactElement {
  const listing = report.listing;
  function selectCity(): void {
    if (listing?.cityCode) setCityCode(listing.cityCode);
  }
  return (
    <Card className="grid gap-3 rounded-xl p-4 wrap-anywhere">
      <div className="flex flex-wrap items-center gap-2">
        {report.reviewStatus && (
          <Badge className={reviewStyles[report.reviewStatus]}>
            {reportReviewLabels[report.reviewStatus]}
          </Badge>
        )}
        <Badge variant="secondary">{report.anonymous ? "匿名发布" : "昵称署名"}</Badge>
        <span className="text-xs tabular-nums text-muted-foreground">
          凭证 {report.evidenceCount} 张
        </span>
      </div>
      {listing?.displayCode && (
        <Link
          to="/listings/$displayCode"
          params={{ displayCode: listing.displayCode }}
          onClick={selectCity}
          className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg bg-muted/60 p-2 active:bg-accent"
        >
          <CoverImage className="size-11 rounded-md" src={listing.coverThumbnailUrl} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{listing.stageName}</span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {listing.displayCode}
            </span>
          </span>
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
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <strong>驳回原因</strong>　{report.rejectionReason}
        </p>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-muted-foreground">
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
          className="inline-flex min-h-11 w-fit items-center text-sm text-primary"
        >
          阅读公开报告
        </Link>
      )}
    </Card>
  );
}
