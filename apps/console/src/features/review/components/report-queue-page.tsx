import type { components } from "@student-union/api-client";
import { reportReviewLabels } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Card, Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable, type TableColumn } from "../../../lib/data-table";
import { StatusBadge } from "../../../lib/status-badge";
import { reportQueue, reportStats } from "../api/reports";
import { complianceLabels, type ReportQueueSearch } from "../schemas/queue";
import { useReviewCity } from "./city-context";
import { FilterSelect } from "./queue-filters";
import { QueueSearchInput } from "./queue-search-input";
import { QueueStats } from "./queue-stats";
import { ReportBatchReject } from "./report-batch-reject";

const route = getRouteApi("/review/reports");

function canReject(row: components["schemas"]["ReviewQueueItem"]): boolean {
  return Boolean(row.reportId && row.reviewStatus === "PENDING_REVIEW");
}

export function ReportQueuePage(): ReactElement {
  const city = useReviewCity();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const queue = useQuery(reportQueue(city, search));
  const stats = useQuery(reportStats(city));
  const rows = queue.data?.items ?? [];
  const tableSelection = useTableSelection({
    rows: rows.filter(canReject),
    getRowKey: (row) => row.reportId ?? "",
    resetKey: JSON.stringify([city, search]),
  });
  const change = (patch: Partial<ReportQueueSearch>, replace = false) =>
    void navigate({ search: { ...search, reviewCity: city, page: 0, ...patch }, replace });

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
    { header: "凭证", cell: (row) => <span className="tabular-nums">{row.evidenceCount}</span> },
    {
      header: "置顶",
      cell: (row) =>
        row.pinned ? (
          <Tag variant="filled" color="processing">
            已置顶
          </Tag>
        ) : (
          "—"
        ),
    },
    {
      header: "审核",
      cell: (row) =>
        row.reportId ? (
          <Link
            className="text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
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
      <Typography.Title level={3} className="m-0!">
        报告审核
      </Typography.Title>
      <div className="grid min-w-0 gap-4" data-tour="review-queue-overview">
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
        <Card size="small">
          <div className="flex flex-wrap items-end gap-3">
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
              key={search.listingId ?? ""}
              label="档案 ID"
              uuid
              value={search.listingId}
              onSubmit={(listingId) => change({ listingId })}
            />
          </div>
        </Card>
      </div>
      <ReportBatchReject key={tableSelection.resetKey} city={city} selection={tableSelection} />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.reportId ?? ""}
        selection={{
          selectedKeys: tableSelection.selectedKeys,
          onChange: tableSelection.setSelectedKeys,
          getCheckboxProps: (row) => ({ disabled: !canReject(row) }),
        }}
        loading={queue.isPending}
        error={queue.error}
        onRetry={() => void queue.refetch()}
        emptyText="当前条件下没有报告"
        onReset={() => void navigate({ search: { reviewCity: city } })}
        pagination={{
          page: search.page,
          size: search.size,
          totalElements: queue.data?.totalElements,
          revalidating: queue.fetchStatus !== "idle",
          onChange: (page, size, replace) => change({ page, size }, replace),
        }}
      />
    </section>
  );
}
