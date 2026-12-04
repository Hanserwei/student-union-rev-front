import { formatLocal } from "@student-union/domain";
import { Card } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ChevronRight, FolderOpen } from "lucide-react";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { publicQuery } from "../../../lib/public-api";
import { PublicAvatar } from "../../../lib/public-avatar";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { ReportBadges } from "./report-badges";
import { ReportRatings } from "./report-ratings";

const route = getRouteApi("/reports/$reportId");

export function ReportDetailPage(): ReactElement {
  const { reportId } = route.useParams();
  const city = useCityCode();
  const query = useQuery(
    publicQuery(city, ["report", reportId], (client, signal) =>
      client.GET("/api/v1/public/reports/{reportId}", { params: { path: { reportId } }, signal }),
    ),
  );
  if (query.isPending) return <ReaderSkeleton />;
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />;
  const report = query.data;
  const listing = report.listing;
  const facts = [
    ["成年年龄区间", report.ageBracket],
    ["身高", report.heightLabel],
    ["体重", report.weightLabel],
    ["体型", report.bodyTypeLabel],
    ["照片相似度", report.photoSimilarityLabel],
    ["服务项", report.serviceItems?.filter((item) => item.trim()).join("、")],
  ].filter(([, value]) => value?.trim());
  const verification = report.verification;
  const author = !report.anonymous && report.author?.displayName?.trim() ? report.author : null;
  return (
    <article className="mx-auto w-full max-w-2xl space-y-3 wrap-anywhere">
      {listing?.displayCode && (
        <Link
          to="/listings/$displayCode"
          params={{ displayCode: listing.displayCode }}
          className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 active:bg-accent"
        >
          {listing.coverThumbnailUrl ? (
            <CoverImage src={listing.coverThumbnailUrl} className="size-11 rounded-lg" />
          ) : (
            <FolderOpen aria-hidden="true" className="size-5 shrink-0 text-primary" />
          )}
          <div className="min-w-0 flex-1">
            <span className="block text-xs text-muted-foreground">关联档案</span>
            <span className="font-medium">
              {listing.stageName}{" "}
              <span className="font-mono text-xs tabular-nums">{listing.displayCode}</span>
            </span>
          </div>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      )}
      <Card className="space-y-4 rounded-xl p-4">
        <header className="space-y-2">
          <ReportBadges pinned={report.pinned} verifiedEvidence={report.verifiedEvidence} />
          <h1 className="text-base font-semibold leading-snug">公开核验报告</h1>
          {(report.publishedAt || author) && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {report.publishedAt && (
                <time className="tabular-nums" dateTime={report.publishedAt}>
                  发布于 {formatLocal(report.publishedAt, undefined, "yyyy-MM-dd HH:mm")}
                </time>
              )}
              {author && (
                <span className="inline-flex items-center gap-1">
                  {author.avatarUrl && <PublicAvatar src={author.avatarUrl} size="size-5" />}
                  作者 · {author.displayName}
                </span>
              )}
            </div>
          )}
        </header>
        <ReportRatings
          recommendationRating={report.recommendationRating}
          valueRating={report.valueRating}
        />
        {!!facts.length && (
          <dl className="grid grid-cols-2 gap-3 border-y border-border py-3">
            {facts.map(([key, value]) => (
              <div key={key}>
                <dt className="text-xs text-muted-foreground">{key}</dt>
                <dd className="mt-1 text-sm tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {report.experienceText?.trim() && (
          <section>
            <h2 className="mb-2 font-semibold">体验正文</h2>
            <p className="whitespace-pre-line text-[15px] leading-relaxed">
              {report.experienceText}
            </p>
          </section>
        )}
      </Card>
      {(verification?.verifiedAt || verification?.displayLabel?.trim()) && (
        <Card className="space-y-1 rounded-xl p-4 text-sm">
          <h2 className="font-semibold">核验信息</h2>
          {verification.verifiedAt && (
            <p className="text-muted-foreground">
              核验时间{" "}
              <time className="tabular-nums" dateTime={verification.verifiedAt}>
                {formatLocal(verification.verifiedAt, undefined, "yyyy-MM-dd HH:mm")}
              </time>
            </p>
          )}
          {verification.displayLabel?.trim() && <p>核验署名 · {verification.displayLabel}</p>}
        </Card>
      )}
    </article>
  );
}
