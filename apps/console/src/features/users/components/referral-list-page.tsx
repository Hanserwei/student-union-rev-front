import { formatLocal } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Typography } from "antd";
import type { ReactElement } from "react";
import { CsvExportButton } from "../../../lib/csv-export-button";
import { DataTable } from "../../../lib/data-table";
import { defaultCsvFilename } from "../../../lib/export-csv";
import { StatusBadge } from "../../../lib/status-badge";
import { referralListOptions } from "../api/queries";
import { referralLabels, referralSearch } from "../schemas/search";
import { MemberLink } from "./member-link";
import { ReferralFilters } from "./referral-filters";

const route = getRouteApi("/admin/referrals");

export function ReferralListPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const records = useQuery(referralListOptions(search));

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          邀请台账
        </Typography.Title>
        <CsvExportButton
          request={{
            path: "/api/v1/admin/referrals/export",
            query: {
              inviterUserId: search.inviterUserId ?? null,
              inviteeUserId: search.inviteeUserId ?? null,
              status: search.status ?? null,
              q: search.q ?? null,
            },
            fallbackFilename: defaultCsvFilename("admin-referrals"),
          }}
        />
      </header>
      <ReferralFilters
        key={JSON.stringify(search)}
        search={search}
        onChange={(next) => void navigate({ search: next })}
      />
      <DataTable
        rows={records.data?.items ?? []}
        rowKey={(r) => r.id ?? r.inviteeUserId ?? ""}
        loading={records.isPending}
        error={records.error}
        onRetry={() => void records.refetch()}
        emptyText="没有符合条件的邀请关系"
        onReset={() => void navigate({ search: referralSearch.parse({}) })}
        pagination={{
          page: search.page,
          size: search.size,
          totalElements: records.data?.totalElements,
          revalidating: records.fetchStatus !== "idle",
          onChange: (page, size, replace) =>
            void navigate({ search: { ...search, page, size }, replace }),
        }}
        columns={[
          {
            header: "邀请人",
            cell: (r) => (
              <MemberLink
                userId={r.inviterUserId}
                displayName={r.inviterDisplayName}
                username={r.inviterUsername}
              />
            ),
          },
          {
            header: "受邀人",
            cell: (r) => (
              <MemberLink
                userId={r.inviteeUserId}
                displayName={r.inviteeDisplayName}
                username={r.inviteeUsername}
              />
            ),
          },
          {
            header: "使用邀请码",
            cell: (r) => <span className="font-mono">{r.inviteCodeUsed}</span>,
          },
          {
            header: "邀请状态",
            cell: (r) => <StatusBadge labels={referralLabels} value={r.status} />,
          },
          { header: "创建时间", cell: (r) => (r.createdAt ? formatLocal(r.createdAt) : "未知") },
          {
            header: "生效时间",
            cell: (r) => (r.qualifiedAt ? formatLocal(r.qualifiedAt) : "尚未生效"),
          },
        ]}
      />
    </section>
  );
}
