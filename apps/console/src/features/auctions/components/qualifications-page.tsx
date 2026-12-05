import { formatLocal } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Typography } from "antd";
import type { ReactElement } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { DataTable } from "../../../lib/data-table";
import { MemberLink } from "../../users";
import { qualificationOptions } from "../api/queries";
import { qualificationSearch } from "../schemas/search";
import { QualificationFilters } from "./qualification-filters";

const route = getRouteApi("/admin/auctions/qualifications");

export function QualificationsPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const query = useQuery(qualificationOptions(search));

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <Typography.Title level={3} className="m-0!">
        中标资格台账
      </Typography.Title>
      <QualificationFilters
        key={JSON.stringify(search)}
        search={search}
        onChange={(next) => void navigate({ search: next })}
      />
      <DataTable
        rows={query.data?.items ?? []}
        rowKey={(r) => r.id ?? String(r.auctionId) + r.userId}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyText="没有符合条件的中标资格"
        onReset={() => void navigate({ search: qualificationSearch.parse({}) })}
        pagination={{
          page: search.page,
          size: search.size,
          totalPages: catalogPageCount(query.data?.totalElements ?? 0, search.size),
          onChange: (page, size) => void navigate({ search: { ...search, page, size } }),
        }}
        columns={[
          { header: "资格名称", cell: (r) => r.qualificationName ?? "未提供" },
          { header: "资格编码", cell: (r) => r.qualificationCode },
          { header: "中标会员", cell: (r) => <MemberLink userId={r.userId} /> },
          {
            header: "竞拍场次",
            cell: (r) =>
              r.auctionId && (
                <Link
                  className="text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
                  to="/admin/auctions/$auctionId"
                  params={{ auctionId: r.auctionId }}
                >
                  {r.auctionId}
                </Link>
              ),
          },
          { header: "发放时间", cell: (r) => r.grantedAt && formatLocal(r.grantedAt) },
        ]}
      />
    </section>
  );
}
