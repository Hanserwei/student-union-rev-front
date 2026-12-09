import type { components } from "@student-union/api-client";
import type { QueryClient } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import { type Activity, activityOptions, configKey, type Task, taskOptions } from "./config";

type Schema = components["schemas"];
type BatchOperationResult = Schema["BatchOperationResult"];
type VersionedTargetUUID = Schema["VersionedTargetUUID"];

function toTargets<T extends { id?: string; version: number }>(
  rows: readonly T[],
  label: string,
): VersionedTargetUUID[] {
  const targets: VersionedTargetUUID[] = [];
  for (const row of rows) {
    if (row.id) targets.push({ id: row.id, expectedVersion: row.version });
  }
  if (targets.length === 0) throw new Error(`未找到可操作的${label}编号，请刷新列表。`);
  return targets;
}

function requireResult(data: BatchOperationResult | undefined): BatchOperationResult {
  if (!data) throw new Error("未收到批量操作结果，请刷新列表核对状态。");
  return data;
}

/** 批量发布所选限时活动。 */
export async function batchPublishActivities(
  rows: readonly Activity[],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/incentives/activities/batch-publish",
    {
      body: { items: toTargets(rows, "活动") },
    },
  );
  return requireResult(data);
}

/** 批量归档所选限时活动。 */
export async function batchArchiveActivities(
  rows: readonly Activity[],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/incentives/activities/batch-archive",
    {
      body: { items: toTargets(rows, "活动") },
    },
  );
  return requireResult(data);
}

/** 批量删除所选限时活动（需 1–500 字操作理由）。 */
export async function batchDeleteActivities(
  rows: readonly Activity[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/incentives/activities/batch-delete",
    {
      body: { items: toTargets(rows, "活动"), reason },
    },
  );
  return requireResult(data);
}

/** 批量启用或停用所选任务规则。 */
export async function batchSetTasksStatus(
  rows: readonly Task[],
  enabled: boolean,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/incentives/tasks/batch-status", {
    body: { enabled, items: toTargets(rows, "任务") },
  });
  return requireResult(data);
}

/** 批量删除已停用且无会员进度的任务规则（需 1–500 字操作理由）。 */
export async function batchDeleteTasks(
  rows: readonly Task[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/incentives/tasks/batch-delete", {
    body: { items: toTargets(rows, "任务"), reason },
  });
  return requireResult(data);
}

/** 批量同步多个会员在指定任务下的累计观测进度。 */
export async function batchSyncTaskProgress(
  taskId: string,
  items: readonly Schema["TaskProgressBatchItem"][],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.PUT(
    "/api/v1/admin/incentives/tasks/{taskId}/members/batch-progress",
    {
      params: { path: { taskId } },
      body: { items: [...items] },
    },
  );
  return requireResult(data);
}

/** 批量补录 Telegram 发言日累计采样（最多 200 条）。 */
export async function batchRecordSpeechSamples(
  items: readonly Schema["SpeechSampleRequest"][],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.PUT("/api/v1/admin/incentives/speech-samples/batch", {
    body: { items: [...items] },
  });
  return requireResult(data);
}

/** 按 UTC 日期升序批量补结多个历史发言日榜（最多 31 天）。 */
export async function batchSettleRankings(
  statDates: readonly string[],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/incentives/rankings/batch-settle", {
    body: { statDates: [...statDates] },
  });
  return requireResult(data);
}

/** 激励批量变更后清理已删详情缓存并刷新激励配置与榜单查询。 */
export async function refreshAfterIncentiveBatch(
  client: QueryClient,
  result: BatchOperationResult,
  deletedKind?: "activity" | "task",
): Promise<void> {
  if (deletedKind) {
    for (const item of result.items) {
      if (item.status === "SUCCEEDED") {
        const queryKey =
          deletedKind === "activity"
            ? activityOptions(item.id).queryKey
            : taskOptions(item.id).queryKey;
        client.removeQueries({ queryKey, exact: true });
      }
    }
  }
  await client.invalidateQueries({ queryKey: configKey });
}
