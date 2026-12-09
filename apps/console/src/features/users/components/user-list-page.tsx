import { formatLocal, roleLabels } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { useTableSelection } from "../../../lib/batch";
import { CsvExportButton } from "../../../lib/csv-export-button";
import { DataTable } from "../../../lib/data-table";
import { defaultCsvFilename } from "../../../lib/export-csv";
import { userListOptions } from "../api/queries";
import { MAX_USER_BATCH } from "../schemas/batch";
import { statusLabels, userSearch } from "../schemas/search";
import { MemberLink } from "./member-link";
import { UserBatchActions } from "./user-batch-actions";
import { UserFilters } from "./user-filters";
import { UserStats } from "./user-stats";

const route = getRouteApi("/admin/users/");

export function UserListPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { session } = route.useRouteContext();
  const list = useQuery(userListOptions(search));
  const rows = list.data?.items ?? [];
  const selection = useTableSelection({
    rows,
    getRowKey: (row) => row.userId ?? "",
    resetKey: JSON.stringify(search),
  });

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          会员治理
        </Typography.Title>
        <CsvExportButton
          request={{
            path: "/api/v1/admin/users/export",
            query: {
              q: search.q ?? null,
              status: search.status ?? null,
              role: search.role ?? null,
              telegramBound: search.telegramBound ?? null,
              reviewCityCode: search.reviewCityCode ?? null,
            },
            fallbackFilename: defaultCsvFilename("admin-users"),
          }}
        />
      </header>
      <div className="grid min-w-0 gap-4" data-tour="users-overview">
        <UserStats />
        <UserFilters
          key={JSON.stringify(search)}
          search={search}
          onChange={(next) => void navigate({ search: next })}
        />
      </div>
      <UserBatchActions
        key={selection.resetKey}
        selection={selection}
        currentUserId={session.userId}
      />
      <DataTable
        rows={rows}
        rowKey={(r) => r.userId ?? r.username ?? ""}
        selection={{
          selectedKeys: selection.selectedKeys,
          onChange: selection.setSelectedKeys,
          getCheckboxProps: (row) => ({ disabled: !row.userId }),
          maxSelection: MAX_USER_BATCH,
        }}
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
          totalElements: list.data?.totalElements,
          revalidating: list.fetchStatus !== "idle",
          onChange: (page, size, replace) =>
            void navigate({ search: { ...search, page, size }, replace }),
        }}
        columns={[
          {
            header: "会员",
            cell: (r) => (
              <div>
                <MemberLink userId={r.userId} label={r.displayName ?? r.username} />
                {r.username && (
                  <Typography.Text type="secondary" className="block truncate text-xs">
                    @{r.username}
                  </Typography.Text>
                )}
              </div>
            ),
          },
          { header: "会员 ID", cell: (r) => <span className="font-mono text-xs">{r.userId}</span> },
          {
            header: "状态",
            cell: (r) => (
              <Tag
                variant="filled"
                color={
                  r.status === "ACTIVE" ? "success" : r.status === "SUSPENDED" ? "error" : "default"
                }
              >
                {r.status ? statusLabels[r.status] : "未知"}
              </Tag>
            ),
          },
          {
            header: "角色",
            cell: (r) => r.roles?.map((role) => roleLabels[role]).join("、") || "未分配",
          },
          {
            header: "Telegram",
            cell: (r) => (
              <Tag variant="filled" color={r.telegramBound ? "processing" : "default"}>
                {r.telegramBound ? "已绑定" : "未绑定"}
              </Tag>
            ),
          },
          { header: "注册时间", cell: (r) => (r.createdAt ? formatLocal(r.createdAt) : "未知") },
        ]}
      />
    </section>
  );
}
