import type { components } from "@student-union/api-client";
import { adminClient } from "../../../lib/clients";
import type { ContentKind } from "../schemas/kinds";
import type { ContentRow, ReorderableContentKind } from "./queries";

export type ContentAction = "status" | "pin" | "feature" | "publish" | "unpublish";
export function actionLabel(action: ContentAction, row: ContentRow): string {
  switch (action) {
    case "status":
      return row.enabled ? "停用" : "启用";
    case "pin":
      return row.pinned ? "取消置顶" : "置顶";
    case "feature":
      return row.featured ? "取消精选" : "设为精选";
    case "publish":
      return "发布";
    case "unpublish":
      return "下架";
  }
}
export async function changeContent(
  kind: ContentKind,
  row: ContentRow,
  action: ContentAction,
  publishedAt: string | null,
): Promise<void> {
  if (!row.id) throw new Error("缺少内容编号，请刷新。");
  // 快捷操作固定用户打开确认框时看到的范围和版本，避免后台刷新将旧决定套用到新稿。
  const params = { path: { id: row.id } },
    body = { cityCode: row.city, expectedVersion: row.version };
  switch (action) {
    case "status":
      await adminClient.fetch.PATCH("/api/v1/admin/content/notices/{id}/status", {
        params,
        body: { ...body, enabled: !row.enabled },
      });
      return;
    case "pin":
      // 省略 pinOrder：置顶时由后端自动排入同范围置顶末尾，取消置顶保留原序号。
      await adminClient.fetch.PATCH("/api/v1/admin/content/announcements/{id}/pin", {
        params,
        body: { ...body, pinned: !row.pinned },
      });
      return;
    case "feature":
      await adminClient.fetch.PATCH("/api/v1/admin/content/entertainments/{id}/featured", {
        params,
        body: { expectedVersion: row.version, featured: !row.featured },
      });
      return;
    case "publish":
    case "unpublish":
      if (kind === "notices") throw new Error("通知条仅支持启停。");
      if (action === "publish" && kind !== "faqs") {
        await adminClient.fetch.POST(`/api/v1/admin/content/${kind}/{id}/publish`, {
          params,
          body: { ...body, publishedAt },
        });
      } else {
        await adminClient.fetch.POST(`/api/v1/admin/content/${kind}/{id}/${action}`, {
          params,
          body,
        });
      }
  }
}
export async function reorderContent(
  kind: ReorderableContentKind,
  cityCode: string | null,
  items: components["schemas"]["OrderItem"][],
): Promise<void> {
  const body = { cityCode, items };
  switch (kind) {
    case "notices":
      await adminClient.fetch.PATCH("/api/v1/admin/content/notices/order", { body });
      return;
    case "faqs":
      await adminClient.fetch.PATCH("/api/v1/admin/content/faqs/order", { body });
      return;
    case "announcements":
      await adminClient.fetch.PATCH("/api/v1/admin/content/announcements/pin-order", { body });
  }
}
export async function deleteContent(
  kind: ContentKind,
  id: string,
  expectedVersion: number,
  reason: string,
): Promise<void> {
  await adminClient.fetch.DELETE(`/api/v1/admin/content/${kind}/{id}`, {
    params: { path: { id } },
    body: { expectedVersion, reason },
  });
}
