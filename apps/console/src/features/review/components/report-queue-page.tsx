import type { components } from "@student-union/api-client";
import { reportReviewLabels } from "@student-union/domain";
import { Card } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { DataTable, type TableColumn } from "../../../lib/data-table";
import { StatusBadge } from "../../../lib/status-badge";
import { reportQueue, reportStats } from "../api/reports";
import { complianceLabels, type ReportQueueSearch } from "../schemas/queue";
import { useReviewCity } from "./city-context";
import { FilterSelect } from "./queue-filters";
import { QueueSearchInput } from "./queue-search-input";
import { QueueStats } from "./queue-stats";

const route = getRouteApi("/review/reports");
export function ReportQueuePage(): ReactElement {
  const city = useReviewCity(),
    search = route.useSearch(),
    navigate = route.useNavigate();
  const queue = useQuery(reportQueue(city, search)),
    stats = useQuery(reportStats(city));
  const change = (patch: Partial<ReportQueueSearch>) =>
    void navigate({ search: { ...search, reviewCity: city, page: 0, ...patch } });
  const columns: TableColumn<components["schemas"]["ReviewQueueItem"]>[] = [
    {
      header: "关联档案",
      cell: (row) => [row.displayCode, row.stageName].filter(Boolean).join(" · ") || "—",
    },
    {
      header: "报告摘要",
      cell: (row) => <span className="line-clamp-2 max-w-xs">{row.excerpt ?? "—"}</span>,
    },
    {
      header: "审核状态",
      cell: (row) => <StatusBadge labels={reportReviewLabels} value={row.reviewStatus} />,
    },
    {
      header: "合规状态",
      cell: (row) => <StatusBadge labels={complianceLabels} value={row.complianceStatus} />,
    },
    { header: "凭证", cell: (row) => row.evidenceCount },
    { header: "置顶", cell: (row) => (row.pinned ? "已置顶" : "—") },
    {
      header: "审核",
      cell: (row) =>
        row.reportId ? (
          <Link
            className="text-primary underline-offset-4 hover:underline"
            to="/review/reports/$reportId"
            params={{ reportId: row.reportId }}
            search={{ ...search, reviewCity: city }}
          >
            打开报告
          </Link>
        ) : (
          "—"
        ),
    },
  ];
  return (
    <section className="grid min-w-0 gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">报告审核</h1>
      <QueueStats
        metrics={[
          ["待审核", stats.data?.pendingCount],
          ["附凭证待审", stats.data?.pendingWithEvidenceCount],
          ["当日通过", stats.data?.approvedTodayCount],
          ["合规已撤销", stats.data?.revokedCount],
        ]}
        error={stats.error}
        onRetry={() => void stats.refetch()}
      />
      <Card className="flex flex-wrap items-end gap-3">
        <FilterSelect
          label="审核状态"
          value={search.reviewStatus}
          options={[
            ["ALL", "全部"],
            ["PENDING_REVIEW", "待审核"],
            ["APPROVED", "已通过"],
            ["REJECTED", "已驳回"],
          ]}
          onChange={(v) => change({ reviewStatus: v ?? "PENDING_REVIEW" })}
        />
        <FilterSelect
          label="合规状态"
          all
          value={search.complianceStatus}
          options={[
            ["PENDING", "待核验"],
            ["VERIFIED", "已核验"],
            ["REVOKED", "已撤销"],
          ]}
          onChange={(v) => change({ complianceStatus: v })}
        />
        {(["hasEvidence", "pinned"] as const).map((key) => (
          <FilterSelect
            key={key}
            label={key === "hasEvidence" ? "附有凭证" : "置顶标志"}
            all
            value={search[key] === undefined ? undefined : search[key] ? "yes" : "no"}
            options={[
              ["yes", "是"],
              ["no", "否"],
            ]}
            onChange={(v) => change({ [key]: v === undefined ? undefined : v === "yes" })}
          />
        ))}
        <QueueSearchInput
          label="档案 ID"
          uuid
          value={search.listingId}
          onSubmit={(listingId) => change({ listingId })}
        />
      </Card>
      <DataTable
        columns={columns}
        rows={queue.data?.items ?? []}
        rowKey={(row) => row.reportId ?? ""}
        loading={queue.isPending}
        error={queue.error}
        onRetry={() => void queue.refetch()}
        emptyText="当前条件下没有报告"
        onReset={() => void navigate({ search: { reviewCity: city } })}
        pagination={{
          page: search.page,
          size: search.size,
          totalPages: Math.ceil((queue.data?.totalElements ?? 0) / search.size),
          onChange: (page, size) => change({ page, size }),
        }}
      />
    </section>
  );
}
