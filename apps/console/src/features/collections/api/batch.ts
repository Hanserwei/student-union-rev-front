import type { components } from "@student-union/api-client";
import type { QueryClient } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import { collectionDetailOptions, collectionKey } from "./collections";

type BatchOperationResult = components["schemas"]["BatchOperationResult"];
type VersionedTargetUUID = components["schemas"]["VersionedTargetUUID"];
export type CollectionBatchRow = components["schemas"]["AdminCollectionRow"];

function toTargets(rows: readonly CollectionBatchRow[]): VersionedTargetUUID[] {
  const targets: VersionedTargetUUID[] = [];
  for (const row of rows) {
    if (row.id) targets.push({ id: row.id, expectedVersion: row.version });
  }
  if (targets.length === 0) throw new Error("未找到可操作的专区编号，请刷新列表。");
  return targets;
}

function requireResult(data: BatchOperationResult | undefined): BatchOperationResult {
  if (!data) throw new Error("未收到批量操作结果，请刷新列表。");
  return data;
}

/** 批量发布已选专区（管理端通过 body 显式传递可选 `cityCode`，严禁发送 `X-City-Code`）。 */
export async function batchPublishCollections(
  rows: readonly CollectionBatchRow[],
  cityCode: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/collections/batch-publish", {
    body: {
      cityCode: cityCode || null,
      items: toTargets(rows),
    },
  });
  return requireResult(data);
}

/** 批量下架已选专区。 */
export async function batchUnpublishCollections(
  rows: readonly CollectionBatchRow[],
  cityCode: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/collections/batch-unpublish", {
    body: {
      cityCode: cityCode || null,
      items: toTargets(rows),
    },
  });
  return requireResult(data);
}

/** 批量删除已选专区，需填写 1–500 字操作理由。 */
export async function batchDeleteCollections(
  rows: readonly CollectionBatchRow[],
  cityCode: string,
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/collections/batch-delete", {
    body: {
      cityCode: cityCode || null,
      items: toTargets(rows),
      reason,
    },
  });
  return requireResult(data);
}

/** 批量变更后移除已删专区的详情缓存，并刷新专区列表。 */
export async function refreshAfterCollectionBatch(
  client: QueryClient,
  result: BatchOperationResult,
  deleted: boolean,
): Promise<void> {
  if (deleted) {
    for (const item of result.items) {
      if (item.status === "SUCCEEDED") {
        client.removeQueries({
          queryKey: collectionDetailOptions(item.id).queryKey,
          exact: true,
        });
      }
    }
  }
  await client.invalidateQueries({ queryKey: collectionKey });
}
