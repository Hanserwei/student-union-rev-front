import { z } from "zod";

export const catalogCitySearch = z.object({ cityCode: z.string().trim().catch("").default("") });
export const publishStatus = z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]);
export const catalogPageSearch = catalogCitySearch.extend({
  page: z.coerce.number().int().nonnegative().catch(0).default(0),
  size: z.coerce.number().int().min(1).max(100).catch(20).default(20),
  publishStatus: publishStatus.or(z.literal("")).catch("").default(""),
});
/** 后端偏移分页允许的最大 offset，包含该边界。 */
export const maxCatalogOffset = 10_000;
export function limitCatalogPage<T extends { page: number; size: number }>(search: T): T {
  return { ...search, page: Math.min(search.page, Math.floor(maxCatalogOffset / search.size)) };
}
export function catalogPageCount(total: number, size: number): number {
  return Math.min(Math.ceil(total / size), Math.floor(maxCatalogOffset / size) + 1);
}
export const collectionSearch = catalogPageSearch.transform(limitCatalogPage);
export const publishLabels = { DRAFT: "草稿", PUBLISHED: "已发布", UNPUBLISHED: "已下架" } as const;
