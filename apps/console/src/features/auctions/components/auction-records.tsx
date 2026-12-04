import { formatLocal } from "@student-union/domain";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { DataTable } from "../../../lib/data-table";
import { MemberLink } from "../../users";
import { bidsOptions, holdsOptions } from "../api/queries";

const route = getRouteApi("/admin/auctions/$auctionId");
const tabClass =
  "min-h-11 rounded-md px-3 text-sm data-active:bg-accent data-active:font-medium md:min-h-8";
const holdStates: Record<string, string> = {
  HELD: "冻结中",
  SETTLED_WINNER: "中标扣款",
  REFUNDED: "已退回",
};
export function AuctionRecords({ auctionId }: { auctionId: string }): ReactElement {
  const { tab, page, size } = route.useSearch(),
    navigate = route.useNavigate();
  const bids = useQuery({ ...bidsOptions(auctionId, page, size), enabled: tab === "bids" });
  const holds = useQuery({ ...holdsOptions(auctionId, page, size), enabled: tab === "holds" });
  const total = tab === "bids" ? bids.data?.totalElements : holds.data?.totalElements;
  const pagination = {
    page,
    size,
    totalPages: catalogPageCount(total ?? 0, size),
    onChange: (page: number, size: number) => void navigate({ search: { tab, page, size } }),
  };
  return (
    <Tabs
      className="grid min-w-0 gap-2"
      value={tab}
      onValueChange={(next) =>
        void navigate({ search: { tab: next === "holds" ? "holds" : "bids", size, page: 0 } })
      }
    >
      <TabsList aria-label="场次流水">
        <TabsTab value="bids" className={tabClass}>
          竞价流水
        </TabsTab>
        <TabsTab value="holds" className={tabClass}>
          持仓担保状态
        </TabsTab>
      </TabsList>
      <TabsPanel value="bids">
        <DataTable
          rows={bids.data?.items ?? []}
          rowKey={(r) => r.bidId ?? r.bidAmount}
          loading={bids.isPending}
          error={bids.error}
          onRetry={() => void bids.refetch()}
          emptyText="该场次暂无竞价流水"
          pagination={pagination}
          columns={[
            {
              header: "出价会员",
              cell: (r) => <MemberLink userId={r.userId} label={r.displayName ?? undefined} />,
            },
            { header: "出价积分", cell: (r) => r.bidAmount },
            { header: "追加冻结", cell: (r) => r.incrementalFreezeAmount },
            { header: "触发延时（秒）", cell: (r) => r.triggeredExtensionSeconds },
            { header: "出价时间", cell: (r) => r.placedAt && formatLocal(r.placedAt) },
          ]}
        />
      </TabsPanel>
      <TabsPanel value="holds">
        <DataTable
          rows={holds.data?.items ?? []}
          rowKey={(r) => r.userId ?? r.highestBidAmount}
          loading={holds.isPending}
          error={holds.error}
          onRetry={() => void holds.refetch()}
          emptyText="该场次暂无持仓记录"
          pagination={pagination}
          columns={[
            { header: "持仓会员", cell: (r) => <MemberLink userId={r.userId} /> },
            {
              header: "持仓状态",
              cell: (r) =>
                r.settlementState &&
                `${holdStates[r.settlementState] ?? "未知"}（${r.settlementState}）`,
            },
            { header: "冻结积分", cell: (r) => r.frozenPoints },
            { header: "最高出价", cell: (r) => r.highestBidAmount },
            { header: "交割时间", cell: (r) => r.settledAt && formatLocal(r.settledAt) },
          ]}
        />
      </TabsPanel>
    </Tabs>
  );
}
