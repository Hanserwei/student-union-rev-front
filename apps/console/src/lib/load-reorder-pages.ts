import type { components } from "@student-union/api-client";
import { maxCatalogOffset } from "./catalog-search";

type Page = components["schemas"][
  | "PageResultAdminActivity"
  | "PageResultAdminAnnouncementCard"
  | "PageResultAdminCollectionRow"
  | "PageResultAdminEntertainmentCard"
  | "PageResultAdminFaq"
  | "PageResultAdminNotice"];

/** 从零连续重排序号前必须取得完整列表。页间数据变化造成重复或缺项时，请管理员重新读取。 */
export async function loadReorderPages<P extends Page>(
  read: (page: number, size: number) => Promise<P | undefined>,
): Promise<NonNullable<P["items"]>[number][]> {
  const size = 100;
  const rows: NonNullable<P["items"]>[number][] = [];
  const ids = new Set<string>();
  for (let page = 0; page * size <= maxCatalogOffset; page++) {
    const result = await read(page, size);
    if (!result?.items) throw new Error("未收到排序列表，请重新加载。");
    const total = result.totalElements;
    if (total !== undefined && total > maxCatalogOffset + size) break;
    for (const row of result.items) {
      if (!row.id || ids.has(row.id)) throw new Error("排序列表已变化，请重新加载。");
      ids.add(row.id);
      rows.push(row);
    }
    if (total !== undefined && rows.length === total) return rows;
    if (result.items.length < size) {
      if (total === undefined) return rows;
      throw new Error("排序列表不完整，请重新加载。");
    }
  }
  throw new Error("查询结果超出接口支持的分页范围，无法读取完整排序列表。");
}
