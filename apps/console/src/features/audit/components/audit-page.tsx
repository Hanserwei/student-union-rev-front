import { formatLocal, formatUtc } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Button, Card, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { CsvExportButton } from "../../../lib/csv-export-button";
import { DataTable } from "../../../lib/data-table";
import { defaultCsvFilename } from "../../../lib/export-csv";
import { TraceId } from "../../../lib/trace-id";
import { type AuditRecord, auditLogOptions } from "../api/audit-logs";
import { AuditDetail } from "./audit-detail";
import { AuditFilters } from "./audit-filters";

const route = getRouteApi("/admin/audit-logs");

function recordKey(record: AuditRecord): string {
  return record.id ?? [record.occurredAt, record.traceId, record.action, record.targetId].join("/");
}

export function AuditPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const logs = useQuery(auditLogOptions(search));
  const rows = logs.data?.items ?? [];
  const [selected, setSelected] = useState<string>();
  const record = rows.find((item) => recordKey(item) === selected);
  const { page = 0, size = 20 } = search;

  function showDetail(item: AuditRecord): void {
    setSelected(recordKey(item));
  }

  return (
    <div className="grid min-w-0 gap-4">
      <header
        className="flex flex-wrap items-center justify-between gap-2"
        data-tour="audit-header"
      >
        <Typography.Title level={3} className="m-0!">
          操作审计日志
        </Typography.Title>
        <CsvExportButton
          request={{
            path: "/api/v1/admin/audit-logs/export",
            query: {
              actorUserId: search.actorUserId ?? null,
              module: search.module ?? null,
              action: search.action ?? null,
              targetType: search.targetType ?? null,
              targetId: search.targetId ?? null,
              cityCode: search.cityCode ?? null,
              from: search.from ?? null,
              to: search.to ?? null,
            },
            fallbackFilename: defaultCsvFilename("admin-audit-logs"),
          }}
        />
      </header>
      <Card size="small" data-tour="audit-filters">
        <AuditFilters
          key={JSON.stringify(search)}
          search={search}
          onChange={(next) => void navigate({ search: next })}
        />
      </Card>
      <DataTable
        rows={rows}
        rowKey={recordKey}
        onRowClick={showDetail}
        error={logs.error}
        loading={logs.isPending}
        onRetry={() => void logs.refetch()}
        emptyText="当前筛选下没有操作审计记录。"
        onReset={() => void navigate({ search: {} })}
        pagination={{
          page,
          size,
          totalElements: logs.data?.totalElements,
          revalidating: logs.fetchStatus !== "idle",
          onChange: (nextPage, nextSize, replace) =>
            void navigate({ search: { ...search, page: nextPage, size: nextSize }, replace }),
        }}
        columns={[
          {
            header: "发生时间",
            cell: ({ occurredAt }) =>
              occurredAt ? (
                <time dateTime={occurredAt} className="block whitespace-nowrap tabular-nums">
                  {formatLocal(occurredAt)}
                  <Typography.Text type="secondary" className="block text-xs">
                    UTC {formatUtc(occurredAt)}
                  </Typography.Text>
                </time>
              ) : (
                "未记录"
              ),
          },
          {
            header: "操作者 / 当时角色",
            cell: (r) => (
              <div className="max-w-44">
                <code className="block break-all text-xs">{r.actorUserId ?? "未记录"}</code>
                <Typography.Text type="secondary" className="block text-xs">
                  {r.actorRoles?.join("、") || "未记录角色"}
                </Typography.Text>
              </div>
            ),
          },
          {
            header: "模块 / 动作",
            cell: (r) => (
              <div className="max-w-40">
                <div className="text-xs text-[var(--ant-color-text-secondary)]">
                  {r.module ?? "未记录模块"}
                </div>
                <div className="font-medium break-all">{r.action ?? "未记录动作"}</div>
              </div>
            ),
          },
          {
            header: "目标",
            cell: (r) => (
              <div className="max-w-44">
                <div className="text-xs text-[var(--ant-color-text-secondary)]">
                  {r.targetType ?? "未记录类型"}
                </div>
                <div className="font-mono text-xs break-all">{r.targetId ?? "未记录 ID"}</div>
              </div>
            ),
          },
          { header: "审计城市", cell: (r) => r.cityCode ?? "全站" },
          {
            header: "操作理由",
            cell: (r) => (
              <span className="block max-w-52 line-clamp-3" title={r.reason ?? undefined}>
                {r.reason ?? "未记录"}
              </span>
            ),
          },
          {
            header: "追踪编号",
            cell: (r) =>
              r.traceId ? (
                <div className="max-w-44">
                  <TraceId value={r.traceId} />
                </div>
              ) : (
                "未记录"
              ),
          },
          {
            header: "详情",
            cell: (r) => (
              <Button
                size="small"
                autoInsertSpace={false}
                onClick={(event) => {
                  event.stopPropagation();
                  showDetail(r);
                }}
              >
                查看详情
              </Button>
            ),
          },
        ]}
      />
      <AuditDetail record={record} onClose={() => setSelected(undefined)} />
    </div>
  );
}
