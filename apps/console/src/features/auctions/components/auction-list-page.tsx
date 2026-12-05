import { PlusOutlined } from "@ant-design/icons";
import { formatLocal, formatUtc } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Button, Tag, Tooltip, Typography } from "antd";
import type { ReactElement } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { DataTable } from "../../../lib/data-table";
import { StatusBadge } from "../../../lib/status-badge";
import { auctionsOptions } from "../api/queries";
import { useAuctionClock } from "../hooks/use-auction-clock";
import { auctionSearch, statusLabels } from "../schemas/search";
import { AuctionFilters } from "./auction-filters";
import { AuctionStats } from "./auction-stats";

const route = getRouteApi("/admin/auctions/");

export function AuctionListPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const list = useQuery(auctionsOptions(search));
  const rows = list.data?.items ?? [];
  const now = useAuctionClock(
    rows.map((r) => r.effectiveEndsAt),
    list.data?.serverOffset ?? 0,
  );

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          竞拍场次
        </Typography.Title>
        <Button
          type="primary"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => void navigate({ to: "/admin/auctions/new" })}
        >
          新建场次
        </Button>
      </header>
      <AuctionStats />
      <AuctionFilters
        key={JSON.stringify(search)}
        search={search}
        onChange={(next) => void navigate({ search: next })}
      />
      <DataTable
        rows={rows}
        rowKey={(r) => r.auctionId ?? r.title ?? ""}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        emptyText="没有符合条件的竞拍场次"
        onReset={() => void navigate({ search: auctionSearch.parse({}) })}
        pagination={{
          page: search.page,
          size: search.size,
          totalPages: catalogPageCount(list.data?.totalElements ?? 0, search.size),
          onChange: (page, size) => void navigate({ search: { ...search, page, size } }),
        }}
        columns={[
          {
            header: "场次",
            cell: (r) =>
              r.auctionId ? (
                <Link
                  className="font-medium text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
                  to="/admin/auctions/$auctionId"
                  params={{ auctionId: r.auctionId }}
                >
                  {r.title ?? r.auctionId}
                </Link>
              ) : (
                r.title
              ),
          },
          {
            header: "状态",
            cell: (r) =>
              r.status === "ACTIVE" && Date.parse(r.effectiveEndsAt ?? "") <= now ? (
                <Tag variant="filled" color="warning" className="m-0!">
                  到期待交割
                </Tag>
              ) : (
                <StatusBadge labels={statusLabels} value={r.status} />
              ),
          },
          { header: "开始时间", cell: (r) => r.startsAt && formatLocal(r.startsAt) },
          {
            header: "实际截止",
            cell: (r) =>
              r.effectiveEndsAt && (
                <Tooltip title={`${formatUtc(r.effectiveEndsAt)} UTC`}>
                  <span className="cursor-help whitespace-nowrap underline decoration-dotted underline-offset-4">
                    <time dateTime={r.effectiveEndsAt}>{formatLocal(r.effectiveEndsAt)}</time>
                  </span>
                </Tooltip>
              ),
          },
          { header: "最高出价", cell: (r) => r.highestBidAmount ?? "尚无出价" },
          { header: "出价次数", cell: (r) => r.bidCount },
          { header: "创建时间", cell: (r) => r.createdAt && formatLocal(r.createdAt) },
        ]}
      />
    </section>
  );
}
