import type { components } from "@student-union/api-client";
import type { QueryClient } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import { listingKey } from "./queries";

type BatchOperationResult = components["schemas"]["BatchOperationResult"];
type VersionedTargetUUID = components["schemas"]["VersionedTargetUUID"];
export type ListingAvailabilityTarget =
  components["schemas"]["ListingBatchAvailabilityRequest"]["availabilityStatus"];
export type ListingBatchRow = components["schemas"]["AdminListingRow"];

function toTargets(rows: readonly ListingBatchRow[]): VersionedTargetUUID[] {
  const targets: VersionedTargetUUID[] = [];
  for (const row of rows) {
    if (row.id) targets.push({ id: row.id, expectedVersion: row.version });
  }
  if (targets.length === 0) throw new Error("未找到可操作的档案编号，请刷新列表。");
  return targets;
}

function requireResult(data: BatchOperationResult | undefined): BatchOperationResult {
  if (!data) throw new Error("未收到批量操作结果，请刷新列表。");
  return data;
}

/** 批量发布已选车库档案（管理端显式通过 body 传递可选 `cityCode`，严禁附带 `X-City-Code`）。 */
export async function batchPublishListings(
  rows: readonly ListingBatchRow[],
  cityCode: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/listings/batch-publish", {
    body: {
      cityCode: cityCode || null,
      items: toTargets(rows),
    },
  });
  return requireResult(data);
}

/** 批量下架已选车库档案，需附带 1–500 字操作理由。 */
export async function batchUnpublishListings(
  rows: readonly ListingBatchRow[],
  cityCode: string,
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/listings/batch-unpublish", {
    body: {
      cityCode: cityCode || null,
      items: toTargets(rows),
      reason,
    },
  });
  return requireResult(data);
}

/** 批量切换已选车库档案的营业状态（`OPEN` / `RESTING` / `UNKNOWN`）。 */
export async function batchAvailabilityListings(
  rows: readonly ListingBatchRow[],
  cityCode: string,
  availabilityStatus: ListingAvailabilityTarget,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/listings/batch-availability", {
    body: {
      availabilityStatus,
      cityCode: cityCode || null,
      items: toTargets(rows),
    },
  });
  return requireResult(data);
}

/** 批量删除已选车库档案（仅草稿/已下架且无关联报告可删除，需附带操作理由）。 */
export async function batchDeleteListings(
  rows: readonly ListingBatchRow[],
  cityCode: string,
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/listings/batch-delete", {
    body: {
      cityCode: cityCode || null,
      items: toTargets(rows),
      reason,
    },
  });
  return requireResult(data);
}

/** 批量变更后移除已删档案的详情缓存，并刷新档案列表与顶部统计卡片。 */
export async function refreshAfterListingBatch(
  client: QueryClient,
  result: BatchOperationResult,
  deleted: boolean,
): Promise<void> {
  if (deleted) {
    for (const item of result.items) {
      if (item.status === "SUCCEEDED") {
        client.removeQueries({ queryKey: [...listingKey, "detail", item.id] });
      }
    }
  }
  await client.invalidateQueries({ queryKey: listingKey });
}
