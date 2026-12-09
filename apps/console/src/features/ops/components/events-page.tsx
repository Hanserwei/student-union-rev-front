import { formatUtc } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Card, Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable } from "../../../lib/data-table";
import { type EventRecord, publicationOptions } from "../api/events";
import { EventBatch } from "./event-batch";
import { EventFilters } from "./event-filters";
import { EventResubmit } from "./event-resubmit";
import { EventStats } from "./event-stats";
import { EventsBatchActions } from "./events-batch-actions";

const route = getRouteApi("/admin/ops/events");

const eventStatusColor = (status: string | undefined): string => {
  switch (status) {
    case "FAILED":
      return "error";
    case "PROCESSING":
      return "processing";
    case "RESUBMITTED":
      return "warning";
    case "COMPLETED":
      return "success";
    default:
      return "default";
  }
};

function eventSelectionDisabledReason(row: EventRecord): string | undefined {
  if (!row.id) return "缺少投递 ID，无法勾选";
  switch (row.status) {
    case "FAILED":
    case "PUBLISHED":
      return undefined;
    case "PROCESSING":
      return "监听器正在处理，无法批量重投";
    case "RESUBMITTED":
      return "已提交重投，无法重复重投";
    default:
      return "当前状态无法批量重投";
  }
}

export function EventsPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const query = useQuery(publicationOptions(search));
  const rows = query.data?.items ?? [];
  const { page = 0, size = 20 } = search;
  const selection = useTableSelection({
    rows,
    getRowKey: (row) => (eventSelectionDisabledReason(row) ? "" : (row.id ?? "")),
    resetKey: JSON.stringify(search),
  });

  return (
    <div className="grid min-w-0 gap-4 tabular-nums">
      <header
        data-tour="ops-events-header"
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <Typography.Title level={3} className="m-0!">
          事件投递运维
        </Typography.Title>
        <div data-tour="ops-events-actions">
          <EventBatch />
        </div>
      </header>
      <EventStats />
      <Card size="small">
        <EventFilters key={JSON.stringify(search)} />
      </Card>
      <Typography.Title level={5} className="m-0!">
        未完成投递
      </Typography.Title>
      <EventsBatchActions key={selection.resetKey} selection={selection} />
      <DataTable<EventRecord>
        rows={rows}
        rowKey={(r) => r.id ?? [r.publicationDate, r.eventType, r.listenerId].join("/")}
        selection={{
          selectedKeys: selection.selectedKeys,
          onChange: selection.setSelectedKeys,
          getCheckboxProps: (row) => {
            const reason = eventSelectionDisabledReason(row);
            return reason ? { disabled: true, title: reason } : {};
          },
        }}
        error={query.error}
        loading={query.isPending}
        onRetry={() => void query.refetch()}
        emptyText="当前筛选下没有未完成投递。"
        onReset={() => void navigate({ search: {} })}
        pagination={{
          page,
          size,
          totalElements: query.data?.totalElements,
          revalidating: query.fetchStatus !== "idle",
          onChange: (nextPage, nextSize, replace) =>
            void navigate({ search: { ...search, page: nextPage, size: nextSize }, replace }),
        }}
        columns={[
          {
            header: "发布时间（UTC，最早在前）",
            cell: (r) => (r.publicationDate ? formatUtc(r.publicationDate) : "未记录"),
          },
          { header: "投递 ID", cell: (r) => <code className="text-xs">{r.id}</code> },
          { header: "事件类型", cell: (r) => r.eventType },
          { header: "监听器 ID", cell: (r) => r.listenerId },
          {
            header: "状态",
            cell: (r) => (
              <Tag variant="filled" color={eventStatusColor(r.status)} className="m-0!">
                {r.status ?? "未知"}
              </Tag>
            ),
          },
          { header: "投递尝试次数", cell: (r) => r.completionAttempts },
          {
            header: "最近重投（UTC）",
            cell: (r) => (r.lastResubmissionDate ? formatUtc(r.lastResubmissionDate) : "未重投"),
          },
          { header: "操作", cell: (r) => <EventResubmit row={r} /> },
        ]}
      />
    </div>
  );
}
