import { Badge, Card, Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { refreshAfterReview } from "../api/invalidate";
import { reportDetail } from "../api/reports";
import { reviewClient } from "../api/review-client";
import { useReviewCity } from "./city-context";
import { DecisionForm } from "./decision-form";
import { ReportEvidences } from "./report-evidences";
import { ReportRecord } from "./report-record";
import { ReportTimeline } from "./report-timeline";

const route = getRouteApi("/review/reports_/$reportId");
export function ReportDetailPage(): ReactElement {
  const { reportId } = route.useParams(),
    search = route.useSearch(),
    city = useReviewCity(),
    cache = useQueryClient();
  const detail = useQuery(reportDetail(city, reportId));
  const [reloaded, setReloaded] = useState(0);
  const refresh = () =>
    void detail.refetch().then((result) => {
      if (result.isSuccess) setReloaded((n) => n + 1);
    });
  const report = detail.data;
  const pending = report?.status === "PENDING_REVIEW";
  async function recordReason(reason: string): Promise<void> {
    if (!report) return;
    const path = pending
      ? "/api/v1/review/reports/{id}/reject"
      : "/api/v1/review/reports/{id}/revoke";
    await reviewClient(city).fetch.POST(path, {
      params: { path: { id: reportId } },
      body: { reason, expectedVersion: report.version },
    });
    await refreshAfterReview(cache, city, "reports");
  }
  return (
    <section className="grid min-w-0 gap-4">
      <Link
        className="justify-self-start text-sm text-primary"
        to="/review/reports"
        search={{ ...search, reviewCity: city }}
      >
        ← 返回报告审核队列
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">
        报告合规审核{report?.displayCode && ` · ${report.displayCode}`}
      </h1>
      {detail.isError ? (
        <ProblemNotice error={detail.error} onRetry={refresh} />
      ) : !report ? (
        <Skeleton className="h-80" />
      ) : (
        <div
          key={JSON.stringify([city, reportId, report.version, reloaded])}
          className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(17rem,1fr)]"
        >
          <div className="grid min-w-0 gap-3">
            <Card>
              {/* 显式选站的审核链接将已授权城市绑定在预览路径上；默认站点沿用当前审核请求头。 */}
              <ReportEvidences
                city={city}
                cityPath={Boolean(search.reviewCity)}
                reportId={reportId}
                items={report.evidences ?? []}
              />
            </Card>
            <ReportRecord report={report} />
            <ReportTimeline city={city} id={reportId} />
          </div>
          <Card className="grid min-w-0 gap-4 border-primary/20 bg-surface-elevated">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
              <h2 className="font-semibold tracking-tight">报告审核决定</h2>
              <Badge variant="info">报告版本 {report.version}</Badge>
            </header>
            {pending ? (
              <>
                <DecisionForm
                  city={city}
                  id={reportId}
                  kind="reports"
                  version={report.version}
                  readyEvidence={
                    report.evidences?.some(
                      (e) => Boolean(e.assetId) && e.processingStatus === "READY",
                    ) ?? false
                  }
                  onRefresh={refresh}
                />
                <ReasonDialog title="驳回报告" onConfirm={recordReason} onRefresh={refresh} />
              </>
            ) : report.status === "APPROVED" && report.complianceStatus === "VERIFIED" ? (
              <ReasonDialog
                title="撤销报告核验"
                description="撤销后该报告将从公开页面移除。"
                onConfirm={recordReason}
                onRefresh={refresh}
              />
            ) : (
              <p className="text-sm text-muted-foreground">当前状态下没有待处理的审核决定。</p>
            )}
          </Card>
        </div>
      )}
    </section>
  );
}
