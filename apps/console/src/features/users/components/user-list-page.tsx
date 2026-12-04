import { formatLocal, roleLabels } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { DataTable } from "../../../lib/data-table";
import { userListOptions } from "../api/queries";
import { statusLabels, userSearch } from "../schemas/search";
import { MemberLink } from "./member-link";
import { UserFilters } from "./user-filters";
import { UserStats } from "./user-stats";

const route = getRouteApi("/admin/users/");
export function UserListPage(): ReactElement {
  const search = route.useSearch(),
    navigate = route.useNavigate();
  const list = useQuery(userListOptions(search));
  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <h1 className="text-xl font-semibold tracking-tight">会员治理</h1>
      <UserStats />
      <UserFilters
        key={JSON.stringify(search)}
        search={search}
        onChange={(next) => void navigate({ search: next })}
      />
      <DataTable
        rows={list.data?.items ?? []}
        rowKey={(r) => r.userId ?? r.username ?? ""}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        emptyText="没有符合条件的会员"
        onReset={() => void navigate({ search: userSearch.parse({}) })}
        onRowClick={(r) => {
          if (r.userId) void navigate({ to: "/admin/users/$userId", params: { userId: r.userId } });
        }}
        pagination={{
          page: search.page,
          size: search.size,
          totalPages: catalogPageCount(list.data?.totalElements ?? 0, search.size),
          onChange: (page, size) => void navigate({ search: { ...search, page, size } }),
        }}
        columns={[
          {
            header: "会员",
            cell: (r) => (
              <div>
                <MemberLink userId={r.userId} label={r.displayName ?? r.username} />
                {r.username && (
                  <div className="truncate text-xs text-muted-foreground">@{r.username}</div>
                )}
              </div>
            ),
          },
          { header: "会员 ID", cell: (r) => <span className="font-mono text-xs">{r.userId}</span> },
          { header: "状态", cell: (r) => (r.status ? statusLabels[r.status] : "未知") },
          {
            header: "角色",
            cell: (r) => r.roles?.map((role) => roleLabels[role]).join("、") || "未分配",
          },
          { header: "Telegram", cell: (r) => (r.telegramBound ? "已绑定" : "未绑定") },
          { header: "注册时间", cell: (r) => (r.createdAt ? formatLocal(r.createdAt) : "未知") },
        ]}
      />
    </section>
  );
}
