import type { components } from "@student-union/api-client";
import type { QueryClient } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import { batchAdjustmentForm } from "../schemas/batch";
import { usersKey } from "./queries";

type Schema = components["schemas"];
type BatchOperationResult = Schema["BatchOperationResult"];
type VersionedTargetUUID = Schema["VersionedTargetUUID"];

/** 会员列表批量操作使用的行数据类型。 */
export type UserBatchRow = Schema["AdminUserSummary"];

/** 批量人工调账请求草稿（金额以精确十进制字符串传递，避免 64 位整数精度丢失）。 */
export interface BatchAdjustmentDraft {
  userIds: readonly string[];
  kind: Schema["BatchAdjustmentRequest"]["kind"];
  direction: Schema["BatchAdjustmentRequest"]["direction"];
  amount: string;
  reason: string;
  batchIdempotencyKey: string;
}

const incentiveAccountsPrefix = ["console", "admin", "incentives", "account"] as const;

function toVersionedTargets(rows: readonly UserBatchRow[]): VersionedTargetUUID[] {
  const targets: VersionedTargetUUID[] = [];
  for (const row of rows) {
    if (row.userId) targets.push({ id: row.userId, expectedVersion: row.version });
  }
  if (targets.length === 0) throw new Error("未找到可操作的会员标识，请刷新列表。");
  return targets;
}

function toUserIds(rows: readonly UserBatchRow[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const row of rows) {
    if (row.userId && !seen.has(row.userId)) {
      seen.add(row.userId);
      ids.push(row.userId);
    }
  }
  if (ids.length === 0) throw new Error("未找到可操作的会员标识，请刷新列表。");
  return ids;
}

function requireResult(data: BatchOperationResult | undefined): BatchOperationResult {
  if (!data) throw new Error("未收到批量操作结果，请刷新列表核对状态。");
  return data;
}

/** 批量停用所选会员账号并吊销其有效会话。 */
export async function batchSuspendUsers(
  rows: readonly UserBatchRow[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/users/batch-suspend", {
    body: {
      reason,
      items: toVersionedTargets(rows),
    },
  });
  return requireResult(data);
}

/** 批量恢复所选停用账号。 */
export async function batchActivateUsers(
  rows: readonly UserBatchRow[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/users/batch-activate", {
    body: {
      reason,
      items: toVersionedTargets(rows),
    },
  });
  return requireResult(data);
}

/** 批量吊销所选账号的全部有效会话。 */
export async function batchRevokeUserSessions(
  rows: readonly UserBatchRow[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/users/batch-revoke-sessions", {
    body: {
      reason,
      userIds: toUserIds(rows),
    },
  });
  return requireResult(data);
}

/** 批量替换所选审核员的动态分城授权（`cityCodes` 为空数组表示清空动态分城）。 */
export async function batchReplaceReviewCities(
  rows: readonly UserBatchRow[],
  cityCodes: readonly string[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.PUT("/api/v1/admin/users/batch-review-cities", {
    body: {
      reason,
      cityCodes: [...cityCodes],
      userIds: toUserIds(rows),
    },
  });
  return requireResult(data);
}

/**
 * 批量对所选会员执行积分或信誉人工调账。
 *
 * Why: OpenAPI 将 `int64` 映射为 JS `number`，通过自定义 `bodySerializer` 写入经校验的原始十进制整数，
 * 避免大额整数在 JSON 序列化前丢失精度；重试时由调用方保持同一个 `batchIdempotencyKey` 防止重复记账。
 */
export async function batchAdjustAccounts(
  draft: BatchAdjustmentDraft,
): Promise<BatchOperationResult> {
  const amount = batchAdjustmentForm.shape.amount.parse(draft.amount);
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/incentives/accounts/batch-adjustments",
    {
      body: {
        userIds: [...draft.userIds],
        kind: draft.kind,
        direction: draft.direction,
        amount: Number(amount),
        reason: draft.reason,
        batchIdempotencyKey: draft.batchIdempotencyKey,
      },
      bodySerializer: (body) => {
        const properties = Object.entries(body).map(
          ([key, value]) =>
            `${JSON.stringify(key)}:${key === "amount" ? amount : JSON.stringify(value)}`,
        );
        return `{${properties.join(",")}}`;
      },
    },
  );
  return requireResult(data);
}

/** 会员批量操作完成后刷新会员列表、详情与顶部统计卡片，调账场景同步刷新已缓存的账户快照。 */
export async function refreshAfterUserBatch(
  client: QueryClient,
  includeAccounts = false,
): Promise<void> {
  await client.invalidateQueries({ queryKey: usersKey });
  if (includeAccounts) {
    await client.invalidateQueries({ queryKey: incentiveAccountsPrefix });
  }
}
