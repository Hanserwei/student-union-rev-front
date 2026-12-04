import { formatLocal, formatUtc } from "@student-union/domain";
import { Button, Card, Drawer, DrawerTrigger } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { DataTable } from "../../../lib/data-table";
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
      <h1 className="text-xl font-semibold tracking-tight">操作审计日志</h1>
      <Card>
        <AuditFilters
          key={JSON.stringify(search)}
          search={search}
          onChange={(next) => void navigate({ search: next })}
        />
      </Card>
      <Drawer
        swipeDirection="right"
        open={Boolean(record)}
        onOpenChange={(open) => {
          if (!open) setSelected(undefined);
        }}
      >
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
            totalPages: catalogPageCount(logs.data?.totalElements ?? 0, size),
            onChange: (page, size) => void navigate({ search: { ...search, page, size } }),
          }}
          columns={[
            {
              header: "发生时间",
              cell: ({ occurredAt }) =>
                occurredAt ? (
                  <time dateTime={occurredAt} className="block whitespace-nowrap tabular-nums">
                    {formatLocal(occurredAt)}
                    <span className="block text-xs text-muted-foreground">
                      UTC {formatUtc(occurredAt)}
                    </span>
                  </time>
                ) : (
                  "未记录"
                ),
            },
            {
              header: "操作者 / 当时角色",
              cell: (r) => (
                <>
                  <code className="text-xs">{r.actorUserId ?? "未记录"}</code>
                  <div className="text-muted-foreground">
                    {r.actorRoles?.join("、") || "未记录角色"}
                  </div>
                </>
              ),
            },
            {
              header: "模块 / 动作",
              cell: (r) => (
                <>
                  {r.module ?? "未记录模块"}
                  <div className="font-medium">{r.action ?? "未记录动作"}</div>
                </>
              ),
            },
            {
              header: "目标",
              cell: (r) => (
                <>
                  {r.targetType ?? "未记录类型"}
                  <div className="font-mono text-xs">{r.targetId ?? "未记录 ID"}</div>
                </>
              ),
            },
            { header: "审计城市", cell: (r) => r.cityCode ?? "全站" },
            {
              header: "操作理由",
              cell: (r) => (
                <span className="line-clamp-3" title={r.reason ?? undefined}>
                  {r.reason ?? "未记录"}
                </span>
              ),
            },
            {
              header: "追踪编号",
              cell: (r) => (r.traceId ? <TraceId value={r.traceId} /> : "未记录"),
            },
            {
              header: "详情",
              cell: (r) => (
                <DrawerTrigger
                  render={<Button size="sm" variant="outline" />}
                  onClick={() => showDetail(r)}
                >
                  查看详情
                </DrawerTrigger>
              ),
            },
          ]}
        />
        {record && <AuditDetail record={record} />}
      </Drawer>
    </div>
  );
}
