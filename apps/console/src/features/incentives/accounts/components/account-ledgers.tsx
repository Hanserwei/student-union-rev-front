import { formatLocal } from "@student-union/domain";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { catalogPageCount } from "../../../../lib/catalog-search";
import { DataTable, type TableColumn } from "../../../../lib/data-table";
import {
  type PointsRow,
  pointsOptions,
  type ReputationRow,
  reputationOptions,
} from "../api/account";

const commonColumns: TableColumn<PointsRow | ReputationRow>[] = [
  { header: "发生时间", cell: (r) => r.occurredAt && formatLocal(r.occurredAt) },
  { header: "分录 ID", cell: (r) => r.id },
  { header: "说明", cell: (r) => r.description },
];
const pointsColumns: TableColumn<PointsRow>[] = [
  ...commonColumns,
  { header: "类型", cell: (r) => r.entryType },
  { header: "可用变动", cell: (r) => r.availableDelta },
  { header: "可用余额", cell: (r) => r.availableBalanceAfter },
  { header: "冻结变动", cell: (r) => r.frozenDelta },
  { header: "冻结余额", cell: (r) => r.frozenBalanceAfter },
];
const reputationColumns: TableColumn<ReputationRow>[] = [
  ...commonColumns,
  { header: "类型", cell: (r) => r.eventType },
  { header: "信誉变动", cell: (r) => r.delta },
  { header: "变动后信誉", cell: (r) => r.balanceAfter },
];
const route = getRouteApi("/admin/incentives/accounts/$userId");
export function AccountLedgers(): ReactElement {
  const { userId } = route.useParams();
  const { tab, page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const points = useQuery(pointsOptions(userId, tab === "points" ? page : 0, size));
  const reputation = useQuery(reputationOptions(userId, tab === "reputation" ? page : 0, size));
  const pagination = {
    page,
    size,
    totalPages: catalogPageCount(
      (tab === "points" ? points.data : reputation.data)?.totalElements ?? 0,
      size,
    ),
    onChange: (page: number, size: number) => void navigate({ search: { tab, page, size } }),
  };
  const tabClass =
    "min-h-11 border-b-2 border-transparent px-3 text-sm text-muted-foreground aria-selected:border-primary aria-selected:font-medium aria-selected:text-primary md:min-h-9";
  return (
    <Tabs
      value={tab}
      onValueChange={(value) =>
        void navigate({
          search: { tab: value === "reputation" ? "reputation" : "points", page: 0, size },
        })
      }
    >
      <TabsList aria-label="会员账本" className="mb-3 flex border-b">
        <TabsTab className={tabClass} value="points">
          积分流水
        </TabsTab>
        <TabsTab className={tabClass} value="reputation">
          信誉事件流水
        </TabsTab>
      </TabsList>
      <TabsPanel value="points">
        <DataTable
          columns={pointsColumns}
          rows={points.data?.items ?? []}
          rowKey={(r) => r.id ?? String(r.occurredAt)}
          loading={points.isPending}
          error={points.error}
          onRetry={() => void points.refetch()}
          pagination={pagination}
          emptyText="暂无积分流水"
        />
      </TabsPanel>
      <TabsPanel value="reputation">
        <DataTable
          columns={reputationColumns}
          rows={reputation.data?.items ?? []}
          rowKey={(r) => r.id ?? String(r.occurredAt)}
          loading={reputation.isPending}
          error={reputation.error}
          onRetry={() => void reputation.refetch()}
          pagination={pagination}
          emptyText="暂无信誉事件"
        />
      </TabsPanel>
    </Tabs>
  );
}
