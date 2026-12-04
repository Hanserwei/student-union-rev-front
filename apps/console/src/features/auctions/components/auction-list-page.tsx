import { formatLocal, formatUtc } from "@student-union/domain";
import { Badge, Button, Tooltip } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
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
  const search = route.useSearch(),
    navigate = route.useNavigate();
  const list = useQuery(auctionsOptions(search));
  const rows = list.data?.items ?? [];
  const now = useAuctionClock(
    rows.map((r) => r.effectiveEndsAt),
    list.data?.serverOffset ?? 0,
  );
  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">竞拍场次</h1>
        <Button nativeButton={false} render={<Link to="/admin/auctions/new" />}>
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
                  className="font-medium text-primary underline"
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
                <Badge variant="warning">到期待交割</Badge>
              ) : (
                <StatusBadge labels={statusLabels} value={r.status} />
              ),
          },
          { header: "开始时间", cell: (r) => r.startsAt && formatLocal(r.startsAt) },
          {
            header: "实际截止",
            cell: (r) =>
              r.effectiveEndsAt && (
                <Tooltip
                  trigger={
                    <button
                      type="button"
                      className="rounded-sm whitespace-nowrap decoration-dotted underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <time dateTime={r.effectiveEndsAt}>{formatLocal(r.effectiveEndsAt)}</time>
                    </button>
                  }
                >
                  {formatUtc(r.effectiveEndsAt)} UTC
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
