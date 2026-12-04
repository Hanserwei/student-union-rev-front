import { isConflictError } from "@student-union/api-client";
import { reportReviewLabels } from "@student-union/domain";
import { Button, Card, Skeleton } from "@student-union/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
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
  async function refresh(): Promise<void> {
    const latest = await reports.refetch();
    if (latest.isSuccess) pin.reset();
  }
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight">全站报告置顶</h1>
      {stats.isPending ? (
        <Skeleton className="h-14" />
      ) : stats.error ? (
        <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        <dl className="grid grid-cols-2 gap-2 lg:grid-cols-6">
          {[
            ["待审核", stats.data.pendingCount],
            ["待审含凭证", stats.data.pendingWithEvidenceCount],
            ["已通过", stats.data.approvedCount],
            ["今日通过（UTC）", stats.data.approvedTodayCount],
            ["已驳回", stats.data.rejectedCount],
            ["已撤销", stats.data.revokedCount],
          ].map(([label, count]) => (
            <Card key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{count}</dd>
            </Card>
          ))}
        </dl>
      )}
      <Card className="grid min-w-0 gap-3">
        <ReportFilters
          key={JSON.stringify([cityCode, search.reviewStatus, search.complianceStatus])}
          search={search}
          onChange={(next) => void navigate({ search: next })}
        />
        {pin.error && <ProblemNotice error={pin.error} onRetry={() => void refresh()} />}
        <DataTable
          rows={reports.data?.items ?? []}
          loading={reports.isPending}
          error={reports.error}
          rowKey={(r) => r.reportId ?? r.displayCode ?? ""}
          onRetry={() => void reports.refetch()}
          emptyText="当前筛选下没有报告。"
          onReset={() => void navigate({ search: {} })}
          pagination={{
            page,
            size,
            totalPages: Math.ceil((reports.data?.totalElements ?? 0) / size),
            onChange: (page, size) => void navigate({ search: (old) => ({ ...old, page, size }) }),
          }}
          columns={[
            {
              header: "档案",
              cell: (r) => (
                <div>
                  {r.stageName ?? "未填写花名"}
                  <div className="font-mono text-xs text-muted-foreground">{r.displayCode}</div>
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
            { header: "凭证", cell: (r) => r.evidenceCount },
            { header: "置顶状态", cell: (r) => (r.pinned ? "已置顶" : "未置顶") },
            {
              header: "操作",
              cell: (r) =>
                canPin(r) ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pin.isPending || isConflictError(pin.error)}
                    onClick={() => pin.mutate(r)}
                  >
                    {r.pinned ? "取消置顶" : "置顶"}
                  </Button>
                ) : (
                  <span className="text-muted-foreground">不可置顶</span>
                ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
