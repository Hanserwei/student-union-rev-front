import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Card, Typography } from "antd";
import type { ReactElement } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable, type TableColumn } from "../../../lib/data-table";
import { StatusBadge } from "../../../lib/status-badge";
import { type ListingQueueRow, listingQueue, listingStats } from "../api/listings";
import { complianceLabels, type ListingQueueSearch, publishLabels } from "../schemas/queue";
import { useReviewCity } from "./city-context";
import { ListingBatchActions } from "./listing-batch-actions";
import { FilterSelect } from "./queue-filters";
import { QueueSearchInput } from "./queue-search-input";
import { QueueStats } from "./queue-stats";

const route = getRouteApi("/review/listings");

export function ListingQueuePage(): ReactElement {
  const city = useReviewCity();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const queue = useQuery(listingQueue(city, search));
  const stats = useQuery(listingStats(city));
  const rows = queue.error ? [] : (queue.data?.items ?? []);
  const selection = useTableSelection({
    rows,
    getRowKey: (row) => row.id ?? "",
    resetKey: JSON.stringify([
      city,
      search.complianceStatus,
      search.publishStatus,
      search.q,
      search.page,
      search.size,
    ]),
  });
  const change = (patch: Partial<ListingQueueSearch>, replace = false) =>
    void navigate({ search: { ...search, reviewCity: city, page: 0, ...patch }, replace });

  const columns: TableColumn<ListingQueueRow>[] = [
    { header: "档案编号", cell: (row) => <strong>{row.displayCode ?? "—"}</strong> },
    { header: "花名", cell: (row) => row.stageName ?? "—" },
    { header: "地标", cell: (row) => row.landmark ?? "—" },
    {
      header: "合规状态",
      cell: (row) => <StatusBadge labels={complianceLabels} value={row.complianceStatus} />,
    },
    {
      header: "发布状态",
      cell: (row) => <StatusBadge labels={publishLabels} value={row.publishStatus} />,
    },
    {
      header: "核验",
      cell: (row) =>
        row.id ? (
          <Link
            className="text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
            to="/review/listings/$listingId"
            params={{ listingId: row.id }}
            search={{ ...search, reviewCity: city }}
          >
            打开档案
          </Link>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <section className="grid min-w-0 gap-4">
      <Typography.Title level={3} className="m-0!">
        档案审核
      </Typography.Title>
      <div className="grid min-w-0 gap-4" data-tour="review-queue-overview">
        <QueueStats
          metrics={[
            ["待核验", stats.data?.pendingCount],
            ["已核验待发布", stats.data?.verifiedUnpublishedCount],
            ["已撤销核验", stats.data?.revokedCount],
          ]}
          error={stats.error}
          onRetry={() => void stats.refetch()}
        />
        <Card size="small">
          <div className="flex flex-wrap items-end gap-3">
            <FilterSelect
              label="合规状态"
              value={search.complianceStatus}
              options={[
                ["PENDING", "待核验"],
                ["VERIFIED", "已核验"],
                ["REVOKED", "已撤销"],
              ]}
              onChange={(v) => change({ complianceStatus: v ?? "PENDING" })}
            />
            <FilterSelect
              label="发布状态"
              all
              value={search.publishStatus}
              options={[
                ["DRAFT", "草稿"],
                ["PUBLISHED", "已发布"],
                ["UNPUBLISHED", "已下架"],
              ]}
              onChange={(v) => change({ publishStatus: v })}
            />
            <QueueSearchInput
              key={search.q ?? ""}
              label="编号、花名或地标"
              value={search.q}
              onSubmit={(q) => change({ q })}
            />
          </div>
        </Card>
      </div>
      <ListingBatchActions key={selection.resetKey} city={city} selection={selection} />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id ?? row.displayCode ?? ""}
        selection={{
          selectedKeys: selection.selectedKeys,
          onChange: selection.setSelectedKeys,
          getCheckboxProps: (row) => ({ disabled: !row.id }),
        }}
        loading={queue.isPending}
        error={queue.error}
        onRetry={() => void queue.refetch()}
        emptyText="当前条件下没有待处理档案"
        onReset={() => void navigate({ search: { reviewCity: city } })}
        pagination={{
          page: search.page,
          size: search.size,
          pageSizeOptions: [20, 50, 100],
          totalElements: queue.data?.totalElements,
          revalidating: queue.fetchStatus !== "idle",
          onChange: (page, size, replace) => change({ page, size }, replace),
        }}
      />
    </section>
  );
}
