import { isConflictError } from "@student-union/api-client";
import { reportReviewLabels } from "@student-union/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Button, Card, Col, Row, Skeleton, Space, Statistic, Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable } from "../../../lib/data-table";
import { ProblemNotice } from "../../../lib/problem-notice";
import { StatusBadge } from "../../../lib/status-badge";
import {
  adminReportsOptions,
  canPin,
  reportAdminKey,
  reportStatsOptions,
  togglePin,
} from "../api/admin-reports";
import { complianceLabels } from "../schemas/reports-search";
import { ReportBatchActions } from "./report-batch-actions";
import { ReportFilters } from "./report-filters";

const route = getRouteApi("/admin/reports");

export function ReportsAdminPage(): ReactElement {
  const search = route.useSearch();
  const { cityCode, page = 0, size = 20 } = search;
  const navigate = route.useNavigate();
  const cache = useQueryClient();
  const reports = useQuery(adminReportsOptions(search));
  const stats = useQuery(reportStatsOptions(cityCode));
  const pin = useMutation({
    mutationFn: togglePin,
    retry: false,
    onSuccess: async (_, report) => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: reportAdminKey }),
        cache.invalidateQueries({ queryKey: ["console", "review", report.cityCode, "reports"] }),
      ]);
    },
  });

  const rows = reports.data?.items ?? [];
  const tableSelection = useTableSelection({
    rows: rows.filter(canPin),
    getRowKey: (row) => row.reportId ?? "",
    resetKey: JSON.stringify([cityCode, search.reviewStatus, search.complianceStatus, page, size]),
  });

  async function refresh(): Promise<void> {
    const latest = await reports.refetch();
    if (latest.isSuccess) pin.reset();
  }

  return (
    <div className="grid min-w-0 gap-4">
      <Typography.Title level={3} className="m-0!">
        全站报告置顶
      </Typography.Title>
      {stats.isPending ? (
        <Skeleton active paragraph={{ rows: 1 }} />
      ) : stats.error ? (
        <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        <Row gutter={[12, 12]}>
          {(
            [
              ["待审核", stats.data.pendingCount],
              ["待审含凭证", stats.data.pendingWithEvidenceCount],
              ["已通过", stats.data.approvedCount],
              ["今日通过（UTC）", stats.data.approvedTodayCount],
              ["已驳回", stats.data.rejectedCount],
              ["已撤销", stats.data.revokedCount],
            ] as const
          ).map(([label, count]) => (
            <Col key={label} xs={12} sm={8} lg={4}>
              <Card size="small">
                <Statistic title={label} value={count} classNames={{ content: "tabular-nums" }} />
              </Card>
            </Col>
          ))}
        </Row>
      )}
      <Card size="small">
        <div className="grid min-w-0 gap-3">
          <ReportFilters
            key={JSON.stringify([cityCode, search.reviewStatus, search.complianceStatus])}
            search={search}
            onChange={(next) => void navigate({ search: next })}
          />
          {pin.error && <ProblemNotice error={pin.error} onRetry={() => void refresh()} />}
          <ReportBatchActions
            key={tableSelection.resetKey}
            cityCode={cityCode}
            selection={tableSelection}
          />
          <DataTable
            rows={rows}
            loading={reports.isPending}
            error={reports.error}
            rowKey={(r) => r.reportId ?? r.displayCode ?? ""}
            selection={{
              selectedKeys: tableSelection.selectedKeys,
              onChange: tableSelection.setSelectedKeys,
              getCheckboxProps: (r) => ({ disabled: !canPin(r) }),
            }}
            onRetry={() => void reports.refetch()}
            emptyText="当前筛选下没有报告。"
            onReset={() => void navigate({ search: {} })}
            pagination={{
              page,
              size,
              totalElements: reports.data?.totalElements,
              revalidating: reports.fetchStatus !== "idle",
              onChange: (nextPage, nextSize, replace) =>
                void navigate({
                  search: (old) => ({ ...old, page: nextPage, size: nextSize }),
                  replace,
                }),
            }}
            columns={[
              {
                header: "档案",
                cell: (r) => (
                  <div>
                    <div>{r.stageName ?? "未填写花名"}</div>
                    <Typography.Text type="secondary" className="font-mono text-xs">
                      {r.displayCode}
                    </Typography.Text>
                  </div>
                ),
              },
              { header: "城市", cell: (r) => r.cityCode ?? "未知" },
              {
                header: "审核状态",
                cell: (r) => <StatusBadge labels={reportReviewLabels} value={r.reviewStatus} />,
              },
              {
                header: "合规状态",
                cell: (r) => <StatusBadge labels={complianceLabels} value={r.complianceStatus} />,
              },
              {
                header: "凭证",
                cell: (r) => <span className="tabular-nums">{r.evidenceCount}</span>,
              },
              {
                header: "置顶状态",
                cell: (r) => (
                  <Tag variant="filled" color={r.pinned ? "processing" : "default"}>
                    {r.pinned ? "已置顶" : "未置顶"}
                  </Tag>
                ),
              },
              {
                header: "操作",
                cell: (r) => (
                  <Space size="small" wrap>
                    {canPin(r) ? (
                      <Button
                        size="small"
                        autoInsertSpace={false}
                        disabled={pin.isPending || isConflictError(pin.error)}
                        onClick={() => pin.mutate(r)}
                      >
                        {r.pinned ? "取消置顶" : "置顶"}
                      </Button>
                    ) : (
                      <Typography.Text type="secondary">不可置顶</Typography.Text>
                    )}
                    {r.reportId && (
                      <Link
                        className="text-sm text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
                        to="/review/reports/$reportId"
                        params={{ reportId: r.reportId }}
                        search={r.cityCode ? { reviewCity: r.cityCode } : {}}
                      >
                        查看审核详情
                      </Link>
                    )}
                  </Space>
                ),
              },
            ]}
          />
        </div>
      </Card>
    </div>
  );
}
