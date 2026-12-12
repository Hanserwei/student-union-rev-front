import { formatLocal } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ChevronRight, FolderOpen, ShieldCheck } from "lucide-react";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { ReportBadges } from "./report-badges";
import { ReportByline } from "./report-byline";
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
  return (
    <article className="mx-auto w-full max-w-2xl space-y-5 wrap-anywhere">
      {listing?.displayCode && (
        <Link
          to="/listings/$displayCode"
          params={{ displayCode: listing.displayCode }}
          className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface-subtle px-4 py-3 hover:bg-muted active:bg-accent motion-safe:transition-colors"
        >
          {listing.coverThumbnailUrl ? (
            <CoverImage
              src={listing.coverThumbnailUrl}
              className="size-12 rounded-lg"
              backdrop="rose"
            />
          ) : (
            <FolderOpen
              aria-hidden="true"
              className="size-11 shrink-0 rounded-full bg-primary-soft p-3 text-primary-soft-foreground"
            />
          )}
          <div className="min-w-0 flex-1">
            <span className="block text-xs text-muted-foreground">关联档案</span>
            <span className="font-semibold">
              {listing.stageName}{" "}
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {listing.displayCode}
              </span>
            </span>
          </div>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      )}
      <header className="space-y-3 px-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-base font-semibold leading-snug md:text-xl">公开核验报告</h1>
          <ReportBadges pinned={report.pinned} verifiedEvidence={report.verifiedEvidence} />
        </div>
        <ReportByline report={report} />
      </header>
      <ReportRatings
        detailed
        recommendationRating={report.recommendationRating}
        valueRating={report.valueRating}
      />
      {report.experienceText?.trim() && (
        <section className="px-1">
          <h2 className="mb-2 text-base font-semibold">体验正文</h2>
          <p className="whitespace-pre-line text-[15px] leading-[1.85]">{report.experienceText}</p>
        </section>
      )}
      {!!facts.length && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-2xl bg-surface-subtle p-4 sm:grid-cols-3">
          {facts.map(([key, value]) => (
            <div key={key}>
              <dt className="text-xs text-muted-foreground">{key}</dt>
              <dd className="mt-1 text-sm font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {(verification?.verifiedAt || verification?.displayLabel?.trim()) && (
        <section className="flex gap-3 rounded-2xl bg-success-soft p-4 text-success-soft-foreground">
          <ShieldCheck size={21} className="shrink-0" aria-hidden />
          <div className="space-y-1.5 text-sm">
            <h2 className="font-semibold">核验信息</h2>
            {verification.displayLabel?.trim() && <p>核验署名 · {verification.displayLabel}</p>}
            {verification.verifiedAt && (
              <p className="text-xs">
                核验时间{" "}
                <time className="tabular-nums" dateTime={verification.verifiedAt}>
                  {formatLocal(verification.verifiedAt, undefined, "yyyy-MM-dd HH:mm")}
                </time>
              </p>
            )}
          </div>
        </section>
      )}
    </article>
  );
}
