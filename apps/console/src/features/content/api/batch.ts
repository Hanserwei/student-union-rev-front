import type { components } from "@student-union/api-client";
import type { QueryClient } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import type { ContentKind } from "../schemas/kinds";
import { type ContentRow, contentDetailOptions, contentKey } from "./queries";

type BatchOperationResult = components["schemas"]["BatchOperationResult"];
type VersionedTargetUUID = components["schemas"]["VersionedTargetUUID"];

function toTargets(rows: readonly ContentRow[]): VersionedTargetUUID[] {
  const targets: VersionedTargetUUID[] = [];
  for (const row of rows) {
    if (row.id) targets.push({ id: row.id, expectedVersion: row.version });
  }
  if (targets.length === 0) throw new Error("未找到可操作的内容编号，请刷新列表。");
  return targets;
}

function requireResult(data: BatchOperationResult | undefined): BatchOperationResult {
  if (!data) throw new Error("未收到批量操作结果，请刷新列表。");
  return data;
}

/** 批量启用或停用通知条。 */
export async function batchNoticeStatus(
  rows: readonly ContentRow[],
  enabled: boolean,
  cityCode: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/content/notices/batch-status", {
    body: {
      cityCode: cityCode || null,
      enabled,
      items: toTargets(rows),
    },
  });
  return requireResult(data);
}

/** 批量发布公告、娱乐文章或 FAQ；公告与娱乐文章支持传入可选的 UTC 预约发布时间。 */
export async function batchPublishContent(
  kind: Exclude<ContentKind, "notices">,
  rows: readonly ContentRow[],
  options: { cityCode: string; publishedAt: string | null },
): Promise<BatchOperationResult> {
  const items = toTargets(rows);
  const cityCode = options.cityCode || null;
  if (kind === "faqs") {
    const { data } = await adminClient.fetch.POST("/api/v1/admin/content/faqs/batch-publish", {
      body: { cityCode, items },
    });
    return requireResult(data);
  }
  const { data } = await adminClient.fetch.POST(`/api/v1/admin/content/${kind}/batch-publish`, {
    body: { cityCode, items, publishedAt: options.publishedAt },
  });
  return requireResult(data);
}

/** 批量下架公告、娱乐文章或 FAQ。 */
export async function batchUnpublishContent(
  kind: Exclude<ContentKind, "notices">,
  rows: readonly ContentRow[],
  cityCode: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(`/api/v1/admin/content/${kind}/batch-unpublish`, {
    body: { cityCode: cityCode || null, items: toTargets(rows) },
  });
  return requireResult(data);
}

/** 批量置顶或取消置顶公告。 */
export async function batchPinAnnouncements(
  rows: readonly ContentRow[],
  pinned: boolean,
  cityCode: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/content/announcements/batch-pin", {
    body: { cityCode: cityCode || null, pinned, items: toTargets(rows) },
  });
  return requireResult(data);
}

/** 批量设置或取消娱乐文章精选状态。 */
export async function batchFeatureEntertainments(
  rows: readonly ContentRow[],
  featured: boolean,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/content/entertainments/batch-featured",
    {
      body: { featured, items: toTargets(rows) },
    },
  );
  return requireResult(data);
}

/** 批量删除内容（需提供 1–500 字审计理由）。 */
export async function batchDeleteContent(
  kind: ContentKind,
  rows: readonly ContentRow[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(`/api/v1/admin/content/${kind}/batch-delete`, {
    body: { items: toTargets(rows), reason },
  });
  return requireResult(data);
}

/** 批量删除成功后移除已删除条目的详情缓存，并统一失效内容列表与顶部统计缓存。 */
export async function refreshAfterContentBatch(
  client: QueryClient,
  kind: ContentKind,
  result: BatchOperationResult,
  deleted: boolean,
): Promise<void> {
  if (deleted) {
    for (const item of result.items) {
      if (item.status === "SUCCEEDED") {
        client.removeQueries({
          queryKey: contentDetailOptions(kind, item.id).queryKey,
          exact: true,
        });
      }
    }
  }
  await client.invalidateQueries({ queryKey: contentKey });
}
