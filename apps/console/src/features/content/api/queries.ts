import type { components } from "@student-union/api-client";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { publishLabels } from "../../../lib/catalog-search";
import { adminClient } from "../../../lib/clients";
import { loadReorderPages } from "../../../lib/load-reorder-pages";
import type { ContentDetail } from "../schemas/draft-defaults";
import {
  announcementCategory,
  announcementLabels,
  type ContentKind,
  entertainmentCategory,
  entertainmentLabels,
} from "../schemas/kinds";
import { booleanFilter, type ContentSearch, contentSearch } from "../schemas/search";

type Schema = components["schemas"];
type ListItem =
  | Schema["AdminNotice"]
  | Schema["AdminAnnouncementCard"]
  | Schema["AdminEntertainmentCard"]
  | Schema["AdminFaq"]
  | ContentDetail;
export const contentKey = ["console", "admin", "content"] as const;

export function contentStatsOptions(cityCode: string) {
  return queryOptions({
    queryKey: [...contentKey, "stats", cityCode],
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/content/stats", {
        signal,
        params: { query: { cityCode: cityCode || null } },
      });
      if (!data) throw new Error("未收到内容统计，请刷新。");
      return data;
    },
  });
}
function listRow(item: ListItem) {
  const published = "publishStatus" in item && item.publishStatus;
  return {
    id: item.id,
    title:
      ("question" in item ? item.question : "title" in item ? item.title : undefined) ||
      "未命名内容",
    category:
      "pinOrder" in item
        ? item.category && announcementLabels[item.category]
        : "featured" in item
          ? item.category && entertainmentLabels[item.category]
          : "category" in item
            ? item.category
            : undefined,
    city: item.cityCode ?? null,
    version: item.version,
    status:
      "enabled" in item
        ? item.enabled
          ? "已启用"
          : "已停用"
        : published
          ? publishLabels[published]
          : "状态未知",
    published: published === "PUBLISHED",
    publishedAt: "publishedAt" in item ? item.publishedAt : null,
    enabled: "enabled" in item && item.enabled,
    pinned: "pinned" in item && item.pinned,
    pinOrder: "pinOrder" in item ? item.pinOrder : 0,
    sortOrder: "sortOrder" in item ? item.sortOrder : 0,
    featured: "featured" in item && item.featured,
    startsAt: "startsAt" in item ? item.startsAt : null,
    endsAt: "endsAt" in item ? item.endsAt : null,
  };
}
export type ContentRow = ReturnType<typeof listRow>;
export function detailToRow(id: string, detail: ContentDetail): ContentRow {
  return { ...listRow(detail), id: detail.id ?? id };
}
async function list(kind: ContentKind, s: ContentSearch, signal: AbortSignal) {
  const base = { cityCode: s.cityCode || null, page: s.page, size: s.size };
  const article = { ...base, publishStatus: s.publishStatus || null, q: s.q.trim() || null };
  switch (kind) {
    case "notices":
      return (
        await adminClient.fetch.GET("/api/v1/admin/content/notices", {
          signal,
          params: {
            query: {
              ...base,
              scope: s.scope,
              enabled: booleanFilter(s.enabled),
              activeNow: booleanFilter(s.activeNow),
            },
          },
        })
      ).data;
    case "announcements":
      return (
        await adminClient.fetch.GET("/api/v1/admin/content/announcements", {
          signal,
          params: {
            query: {
              ...article,
              category: announcementCategory.safeParse(s.category).data ?? null,
              pinned: booleanFilter(s.pinned),
            },
          },
        })
      ).data;
    case "entertainments":
      return (
        await adminClient.fetch.GET("/api/v1/admin/content/entertainments", {
          signal,
          params: {
            query: {
              ...article,
              category: entertainmentCategory.safeParse(s.category).data ?? null,
              featured: booleanFilter(s.featured),
            },
          },
        })
      ).data;
    case "faqs":
      return (
        await adminClient.fetch.GET("/api/v1/admin/content/faqs", {
          signal,
          params: { query: { ...article, category: s.category || null } },
        })
      ).data;
  }
}
export function contentListOptions(kind: ContentKind, s: ContentSearch) {
  return queryOptions({
    queryKey: [...contentKey, "list", kind, s],
    queryFn: async ({ signal }) => {
      const data = await list(kind, s, signal);
      if (!data) throw new Error("未收到内容列表，请刷新。");
      return { rows: (data.items ?? []).map(listRow), total: data.totalElements ?? 0 };
    },
  });
}
export type ReorderableContentKind = "notices" | "faqs" | "announcements";

export function contentReorderOptions(kind: ReorderableContentKind, cityCode: string) {
  const targetCity = cityCode || null;
  return queryOptions({
    queryKey: [...contentKey, "reorder", kind, targetCity],
    queryFn: async ({ signal }): Promise<ContentRow[]> => {
      const filters = contentSearch.parse({
        cityCode,
        scope: targetCity ? "CITY" : "GLOBAL",
        pinned: true,
      });
      const rows = await loadReorderPages((page, size) =>
        list(kind, { ...filters, page, size }, signal),
      );
      // 问答与公告列表接口在 cityCode 为空时返回全城与全站混合结果，按“全站”排序前须过滤出 city === null。
      return rows
        .map(listRow)
        .filter((row) => row.city === targetCity && (kind !== "announcements" || row.pinned));
    },
  });
}
export function contentDetailOptions(kind: ContentKind, id: string) {
  return queryOptions({
    queryKey: [...contentKey, "detail", kind, id],
    enabled: Boolean(id),
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET(`/api/v1/admin/content/${kind}/{id}`, {
        signal,
        params: { path: { id } },
      });
      if (!data) throw new Error("未收到内容详情，请刷新。");
      return data;
    },
  });
}

export async function refreshAfterContentDeletion(
  client: QueryClient,
  kind: ContentKind,
  id: string,
): Promise<void> {
  // 历史导航可能重新打开已删除的编辑页，先移除详情快照，再更新列表与统计。
  client.removeQueries({ queryKey: contentDetailOptions(kind, id).queryKey, exact: true });
  await client.invalidateQueries({ queryKey: contentKey });
}
