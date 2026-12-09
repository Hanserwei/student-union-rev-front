import type { BatchActionItem, BatchOperationResult } from "../../../lib/batch";
import {
  batchFeatureEntertainments,
  batchNoticeStatus,
  batchPinAnnouncements,
  batchPublishContent,
  batchUnpublishContent,
} from "../api/batch";
import type { ContentRow } from "../api/queries";
import { type ContentKind, contentLabels } from "../schemas/kinds";

/** 内容批量操作（不含删除）的动作标识。 */
export type ContentBatchAction =
  | "enable"
  | "disable"
  | "publish"
  | "unpublish"
  | "pin"
  | "unpin"
  | "feature"
  | "unfeature";

/** 已固化的待确认批量操作上下文。 */
export interface PendingContentBatch {
  action: ContentBatchAction;
  title: string;
  description: string;
  danger: boolean;
  rows: readonly ContentRow[];
  labels: ReadonlyMap<string, string>;
}

/** 构造行 ID 到可读标题的映射表，供失败明细弹窗展示。 */
export function buildContentLabelMap(rows: readonly ContentRow[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.id) map.set(row.id, row.title);
  }
  return map;
}

/** 根据内容类型生成批量操作栏按钮配置。 */
export function buildContentBatchActions(
  kind: ContentKind,
  count: number,
  onConfirmAction: (
    action: ContentBatchAction,
    title: string,
    description: string,
    danger?: boolean,
  ) => void,
  onDelete: () => void,
): BatchActionItem[] {
  const label = contentLabels[kind];
  if (kind === "notices") {
    return [
      {
        key: "enable",
        label: "批量启用",
        primary: true,
        onClick: () =>
          onConfirmAction("enable", "批量启用通知条", `确定启用已选的 ${count} 条通知条吗？`),
      },
      {
        key: "disable",
        label: "批量停用",
        danger: true,
        onClick: () =>
          onConfirmAction(
            "disable",
            "批量停用通知条",
            `确定停用已选的 ${count} 条通知条吗？`,
            true,
          ),
      },
      { key: "delete", label: "批量删除", danger: true, onClick: onDelete },
    ];
  }

  return [
    {
      key: "publish",
      label: "批量发布",
      primary: true,
      onClick: () =>
        onConfirmAction(
          "publish",
          `批量发布${label}`,
          kind === "faqs"
            ? `确定发布已选的 ${count} 条${label}吗？`
            : `确定发布已选的 ${count} 条${label}吗？留空发布时间则立即公开。`,
        ),
    },
    {
      key: "unpublish",
      label: "批量下架",
      danger: true,
      onClick: () =>
        onConfirmAction(
          "unpublish",
          `批量下架${label}`,
          `确定下架已选的 ${count} 条${label}吗？下架后公众将不可见。`,
          true,
        ),
    },
    ...(kind === "announcements"
      ? [
          {
            key: "pin",
            label: "批量置顶",
            onClick: () =>
              onConfirmAction(
                "pin",
                "批量置顶公告",
                `确定置顶已选的 ${count} 条公告吗？置顶项将按顺序追加到置顶末尾。`,
              ),
          },
          {
            key: "unpin",
            label: "批量取消置顶",
            onClick: () =>
              onConfirmAction(
                "unpin",
                "批量取消置顶公告",
                `确定取消置顶已选的 ${count} 条公告吗？不会影响发布状态。`,
              ),
          },
        ]
      : []),
    ...(kind === "entertainments"
      ? [
          {
            key: "feature",
            label: "批量设为精选",
            onClick: () =>
              onConfirmAction(
                "feature",
                "批量设为精选",
                `确定将已选的 ${count} 条娱乐文章设为精选吗？`,
              ),
          },
          {
            key: "unfeature",
            label: "批量取消精选",
            onClick: () =>
              onConfirmAction(
                "unfeature",
                "批量取消精选",
                `确定取消已选的 ${count} 条娱乐文章的精选标记吗？`,
              ),
          },
        ]
      : []),
    { key: "delete", label: "批量删除", danger: true, onClick: onDelete },
  ];
}

/** 执行非删除类内容批量写操作。 */
export async function runContentBatchAction(
  kind: ContentKind,
  pending: PendingContentBatch,
  cityCode: string,
  publishedAt: string | null,
): Promise<BatchOperationResult> {
  switch (pending.action) {
    case "enable":
      return batchNoticeStatus(pending.rows, true, cityCode);
    case "disable":
      return batchNoticeStatus(pending.rows, false, cityCode);
    case "publish":
      if (kind === "notices") throw new Error("通知条不支持发布操作。");
      return batchPublishContent(kind, pending.rows, { cityCode, publishedAt });
    case "unpublish":
      if (kind === "notices") throw new Error("通知条不支持下架操作。");
      return batchUnpublishContent(kind, pending.rows, cityCode);
    case "pin":
      return batchPinAnnouncements(pending.rows, true, cityCode);
    case "unpin":
      return batchPinAnnouncements(pending.rows, false, cityCode);
    case "feature":
      return batchFeatureEntertainments(pending.rows, true);
    case "unfeature":
      return batchFeatureEntertainments(pending.rows, false);
  }
}
