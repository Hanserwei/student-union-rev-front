import { formatUtc } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { DataTable } from "../../../lib/data-table";
import { TraceId } from "../../../lib/trace-id";
import { type AccessEntry, accessOptions } from "../api/media";

const route = getRouteApi("/admin/ops/media");
export function AccessTable(): ReactElement {
  const search = route.useSearch(),
    navigate = route.useNavigate();
  const query = useQuery(accessOptions(search));
  const { page = 0, size = 20 } = search;
  return (
    <DataTable<AccessEntry>
      rows={query.data?.items ?? []}
      rowKey={(r) => r.id ?? [r.occurredAt, r.traceId, r.action].join("/")}
      error={query.error}
      loading={query.isPending}
      onRetry={() => void query.refetch()}
      emptyText="当前筛选下没有凭证访问记录。"
      onReset={() => void navigate({ search: { tab: "audit" } })}
      pagination={{
        page,
        size,
        totalPages: catalogPageCount(query.data?.totalElements ?? 0, size),
        onChange: (page, size) => void navigate({ search: { ...search, page, size } }),
      }}
      columns={[
        {
          header: "访问结果",
          cell: (r) =>
            r.granted ? (
              "允许"
            ) : (
              <strong className="rounded-md bg-destructive/10 px-2 py-1 text-destructive">
                拒绝访问
              </strong>
            ),
        },
        {
          header: "发生时间（UTC）",
          cell: (r) => (r.occurredAt ? formatUtc(r.occurredAt) : "未记录"),
        },
        {
          header: "城市 / 动作",
          cell: (r) => (
            <>
              {r.cityCode ?? "未记录"}
              <div>{r.action}</div>
            </>
          ),
        },
        {
          header: "操作者 / 角色",
          cell: (r) => (
            <>
              {r.actorUserId ?? "未记录"}
              <div className="text-xs">{r.actorRoles?.join("、")}</div>
            </>
          ),
        },
        { header: "资产 ID", cell: (r) => r.assetId ?? "未记录" },
        { header: "报告 ID", cell: (r) => r.reportId ?? "未关联" },
        { header: "原因", cell: (r) => r.reason ?? "未记录" },
        { header: "追踪编号", cell: (r) => (r.traceId ? <TraceId value={r.traceId} /> : "未记录") },
      ]}
    />
  );
}
