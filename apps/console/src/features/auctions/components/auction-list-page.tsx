import { PlusOutlined } from "@ant-design/icons";
import type { components } from "@student-union/api-client";
import { formatLocal, formatUtc } from "@student-union/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { App, Button, Tag, Tooltip, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable } from "../../../lib/data-table";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import { StatusBadge } from "../../../lib/status-badge";
import { MAX_AUCTION_BATCH } from "../api/batch";
import { auctionDeleteBlockReason, deleteAuction } from "../api/mutations";
import { auctionKey, auctionsOptions } from "../api/queries";
import { useAuctionClock } from "../hooks/use-auction-clock";
import { auctionSearch, statusLabels } from "../schemas/search";
import { AuctionBatchActions } from "./auction-batch-actions";
import { AuctionFilters } from "./auction-filters";
import { AuctionStats } from "./auction-stats";

const route = getRouteApi("/admin/auctions/");
type AuctionRow = components["schemas"]["AdminAuctionSummary"];

export function AuctionListPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [deleteTarget, setDeleteTarget] = useState<AuctionRow>();
  const list = useQuery(auctionsOptions(search));
  const rows = list.data?.items ?? [];
  const selection = useTableSelection({
    rows,
    getRowKey: (row) => row.auctionId ?? "",
    resetKey: JSON.stringify(search),
  });
  const now = useAuctionClock(
    rows.map((r) => r.effectiveEndsAt),
    list.data?.serverOffset ?? 0,
  );

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header
        data-tour="auctions-header"
        className="flex flex-wrap items-center justify-between gap-2"
      >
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
      <AuctionBatchActions key={`batch-${selection.resetKey}`} selection={selection} />
      <DataTable
        rows={rows}
        rowKey={(r) => r.auctionId ?? r.title ?? ""}
        selection={{
          selectedKeys: selection.selectedKeys,
          onChange: selection.setSelectedKeys,
          getCheckboxProps: (row) => ({ disabled: !row.auctionId }),
          maxSelection: MAX_AUCTION_BATCH,
        }}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        emptyText="没有符合条件的竞拍场次"
        onReset={() => void navigate({ search: auctionSearch.parse({}) })}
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
          { header: "开始时间（本地）", cell: (r) => r.startsAt && formatLocal(r.startsAt) },
          {
            header: "实际截止（本地）",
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
          { header: "创建时间（本地）", cell: (r) => r.createdAt && formatLocal(r.createdAt) },
          {
            header: "操作",
            cell: (r) => {
              const blockReason = auctionDeleteBlockReason(r.status, r.bidCount);
              return (
                <RowActions
                  label={r.title ?? r.auctionId ?? "竞拍场次"}
                  disabled={!r.auctionId}
                  items={[
                    {
                      label: "查看详情",
                      onClick: () => {
                        if (r.auctionId) {
                          void navigate({
                            to: "/admin/auctions/$auctionId",
                            params: { auctionId: r.auctionId },
                          });
                        }
                      },
                    },
                    {
                      label: "删除",
                      destructive: true,
                      separatorBefore: true,
                      disabled: Boolean(blockReason),
                      ...(blockReason ? { disabledReason: blockReason } : {}),
                      onClick: () => setDeleteTarget(r),
                    },
                  ]}
                />
              );
            },
          },
        ]}
      />
      {deleteTarget && (
        <ReasonDialog
          title="删除场次"
          description={`即将永久删除竞拍场次「${deleteTarget.title ?? deleteTarget.auctionId}」，删除后不可恢复。`}
          onDismiss={() => setDeleteTarget(undefined)}
          onRefresh={() => void client.invalidateQueries({ queryKey: auctionKey })}
          onConfirm={async (reason) => {
            if (!deleteTarget.auctionId) throw new Error("缺少场次标识。");
            await deleteAuction(deleteTarget.auctionId, deleteTarget.version, reason);
            message.success("已删除竞拍场次");
            await client.invalidateQueries({ queryKey: auctionKey });
          }}
        />
      )}
    </section>
  );
}
