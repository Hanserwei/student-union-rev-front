import type { components } from "@student-union/api-client";
import type { QueryClient } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import { auctionDetailOptions, auctionKey } from "./queries";

type Schema = components["schemas"];
type BatchOperationResult = Schema["BatchOperationResult"];
type VersionedTargetUUID = Schema["VersionedTargetUUID"];

/** 竞拍场次批量操作单次上限（与后端 `AuctionBatchRequest` 校验对齐）。 */
export const MAX_AUCTION_BATCH = 50;

/** 竞拍场次列表批量操作行类型。 */
export type AuctionBatchRow = Schema["AdminAuctionSummary"];

function toTargets(rows: readonly AuctionBatchRow[]): VersionedTargetUUID[] {
  const targets: VersionedTargetUUID[] = [];
  for (const row of rows) {
    if (row.auctionId) targets.push({ id: row.auctionId, expectedVersion: row.version });
  }
  if (targets.length === 0) throw new Error("未找到可操作的竞拍场次编号，请刷新列表。");
  return targets;
}

function requireResult(data: BatchOperationResult | undefined): BatchOperationResult {
  if (!data) throw new Error("未收到批量操作结果，请刷新列表核对状态。");
  return data;
}

/** 批量上架激活所选待开拍竞拍场次。 */
export async function batchActivateAuctions(
  rows: readonly AuctionBatchRow[],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/auctions/batch-activate", {
    body: { items: toTargets(rows) },
  });
  return requireResult(data);
}

/** 批量手动交割已到实际截止时间的开放竞拍场次。 */
export async function batchSettleAuctions(
  rows: readonly AuctionBatchRow[],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/auctions/batch-settle", {
    body: { items: toTargets(rows) },
  });
  return requireResult(data);
}

/** 批量取消竞拍场次并全额退还所有参与者的冻结积分（需 1–500 字操作理由）。 */
export async function batchCancelAuctions(
  rows: readonly AuctionBatchRow[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/auctions/batch-cancel", {
    body: { items: toTargets(rows), reason },
  });
  return requireResult(data);
}

/** 批量删除无出价、持仓和资格历史的草稿/已取消竞拍场次（需 1–500 字操作理由）。 */
export async function batchDeleteAuctions(
  rows: readonly AuctionBatchRow[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/auctions/batch-delete", {
    body: { items: toTargets(rows), reason },
  });
  return requireResult(data);
}

/** 竞拍批量操作完成后移除已删场次的详情缓存，并刷新场次列表与顶部 6 项 KPI 统计卡片。 */
export async function refreshAfterAuctionBatch(
  client: QueryClient,
  result: BatchOperationResult,
  deleted: boolean,
): Promise<void> {
  if (deleted) {
    for (const item of result.items) {
      if (item.status === "SUCCEEDED") {
        client.removeQueries({
          queryKey: auctionDetailOptions(item.id).queryKey,
          exact: true,
        });
      }
    }
  }
  await client.invalidateQueries({ queryKey: auctionKey });
}
