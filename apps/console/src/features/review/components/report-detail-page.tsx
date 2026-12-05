import { ArrowLeftOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Card, Grid, Skeleton, Space, Splitter, Tag, Typography } from "antd";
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
  const { reportId } = route.useParams();
  const search = route.useSearch();
  const city = useReviewCity();
  const cache = useQueryClient();
  const screens = Grid.useBreakpoint();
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

  const resetKey = report ? JSON.stringify([city, reportId, report.version, reloaded]) : "";

  const leftPane = report ? (
    <div className="grid min-w-0 gap-4">
      <Card size="small">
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
  ) : null;

  const rightPane = report ? (
    <Card
      size="small"
      title="报告审核决定"
      extra={
        <Tag variant="filled" color="processing">
          报告版本 {report.version}
        </Tag>
      }
    >
      {pending ? (
        <div className="grid gap-3">
          <DecisionForm
            city={city}
            id={reportId}
            kind="reports"
            version={report.version}
            readyEvidence={
              report.evidences?.some((e) => Boolean(e.assetId) && e.processingStatus === "READY") ??
              false
            }
            onRefresh={refresh}
          />
          <div>
            <ReasonDialog title="驳回报告" onConfirm={recordReason} onRefresh={refresh} />
          </div>
        </div>
      ) : report.status === "APPROVED" && report.complianceStatus === "VERIFIED" ? (
        <ReasonDialog
          title="撤销报告核验"
          description="撤销后该报告将从公开页面移除。"
          onConfirm={recordReason}
          onRefresh={refresh}
        />
      ) : (
        <Typography.Text type="secondary">当前状态下没有待处理的审核决定。</Typography.Text>
      )}
    </Card>
  ) : null;

  return (
    <section className="grid min-w-0 gap-4">
      <div>
        <Space size="small">
          <Link
            className="inline-flex items-center gap-1.5 text-sm text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
            to="/review/reports"
            search={{ ...search, reviewCity: city }}
          >
            <ArrowLeftOutlined aria-hidden="true" />
            返回报告审核队列
          </Link>
        </Space>
      </div>
      <Typography.Title level={3} className="m-0!">
        报告合规审核{report?.displayCode && ` · ${report.displayCode}`}
      </Typography.Title>
      {detail.isError ? (
        <ProblemNotice error={detail.error} onRetry={refresh} />
      ) : !report ? (
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      ) : screens.lg ? (
        <Splitter key={resetKey} className="items-start">
          <Splitter.Panel defaultSize="62%" min="40%" max="75%">
            <div className="min-w-0 pr-3">{leftPane}</div>
          </Splitter.Panel>
          <Splitter.Panel min={300}>
            <div className="min-w-0 pl-3">{rightPane}</div>
          </Splitter.Panel>
        </Splitter>
      ) : (
        <div key={resetKey} className="grid min-w-0 gap-4">
          {leftPane}
          {rightPane}
        </div>
      )}
    </section>
  );
}
