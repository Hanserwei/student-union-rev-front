import type { components } from "@student-union/api-client";
import { adminClient } from "../../../lib/clients";
import { type DisplayTotals, readExactTotals } from "../../../lib/exact-totals";

type Schema = components["schemas"];
export async function createAuction(body: Schema["AuctionCreation"]): Promise<string> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/auctions", { body });
  if (!data?.auctionId) throw new Error("未收到场次编号，请返回列表核对创建结果。");
  return data.auctionId;
}
export async function reviseAuction(
  auctionId: string,
  body: Schema["AuctionRevision"],
): Promise<void> {
  await adminClient.fetch.PUT("/api/v1/admin/auctions/{auctionId}", {
    params: { path: { auctionId } },
    body,
  });
}
export async function changeStatus(
  action: "activate" | "settle",
  auctionId: string,
  expectedVersion: number,
): Promise<void> {
  const path =
    action === "activate"
      ? "/api/v1/admin/auctions/{auctionId}/activate"
      : "/api/v1/admin/auctions/{auctionId}/settle";
  await adminClient.fetch.POST(path, {
    params: { path: { auctionId } },
    body: { expectedVersion },
  });
}
export async function cancelAuction(
  auctionId: string,
  expectedVersion: number,
  reason: string,
): Promise<DisplayTotals<Schema["AuctionCancellationReceipt"], "refundedPointsTotal">> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/auctions/{auctionId}/cancel", {
    parseAs: "text",
    params: { path: { auctionId } },
    body: { expectedVersion, reason },
  });
  return readExactTotals("AuctionCancellationReceipt", data, "refundedPointsTotal");
}
export async function deleteAuction(
  auctionId: string,
  expectedVersion: number,
  reason: string,
): Promise<void> {
  await adminClient.fetch.DELETE("/api/v1/admin/auctions/{auctionId}", {
    params: { path: { auctionId } },
    body: { expectedVersion, reason },
  });
}
export function auctionDeleteBlockReason(
  status: string | undefined,
  bidCount: number,
): string | undefined {
  if (bidCount > 0) return `已有 ${bidCount} 次出价记录，不可删除`;
  if (status !== "SCHEDULED" && status !== "CANCELLED") {
    return status === "ACTIVE" ? "已上架场次不可删除，请先取消后再删除" : "已交割场次不可删除";
  }
  return undefined;
}
