import type { components } from "@student-union/api-client";
import { adminClient } from "../../../lib/clients";
import type { Tag } from "./tags";

type BatchOperationResult = components["schemas"]["BatchOperationResult"];
type VersionedTargetUUID = components["schemas"]["VersionedTargetUUID"];
export type TagBatchCreateItem = components["schemas"]["TagBatchCreateItem"];

function toTargets(tags: readonly Tag[]): VersionedTargetUUID[] {
  const targets: VersionedTargetUUID[] = [];
  for (const tag of tags) {
    if (tag.id) targets.push({ id: tag.id, expectedVersion: tag.version });
  }
  if (targets.length === 0) throw new Error("未找到可操作的标签编号，请刷新标签字典。");
  return targets;
}

function requireResult(data: BatchOperationResult | undefined): BatchOperationResult {
  if (!data) throw new Error("未收到批量操作结果，请刷新标签字典。");
  return data;
}

/** 批量在指定标签组下创建标签（最多 50 条），返回逐项创建及合规/重码拦截明细。 */
export async function batchCreateTags(
  groupId: string,
  items: TagBatchCreateItem[],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/tags/batch-create", {
    body: { groupId, items },
  });
  return requireResult(data);
}

/** 批量修改已选标签的启用状态或快捷筛选标记（`enabled` 与 `quickFilter` 至少提供一个）。 */
export async function batchUpdateTagStatus(
  tags: readonly Tag[],
  patch: { enabled: boolean } | { quickFilter: boolean },
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/tags/batch-status", {
    body: {
      ...patch,
      items: toTargets(tags),
    },
  });
  return requireResult(data);
}

/** 批量删除已选标签，需填写 1–500 字操作理由；被档案或专区引用的标签将在结果明细中返回 409。 */
export async function batchDeleteTags(
  tags: readonly Tag[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/tags/batch-delete", {
    body: {
      items: toTargets(tags),
      reason,
    },
  });
  return requireResult(data);
}
