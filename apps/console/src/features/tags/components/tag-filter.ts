import type { Tag, TagGroup } from "../api/tags";

export interface FilteredTagGroup {
  group: TagGroup;
  /** 标签组名称或编码本身命中了搜索词。 */
  groupMatched: boolean;
  /** 组内命中搜索词的标签列表（无搜索词时为空）。 */
  matchedTags: Tag[];
}

function includesKeyword(value: string | undefined, keyword: string): boolean {
  return Boolean(value?.toLowerCase().includes(keyword));
}

/**
 * 按搜索词在客户端过滤标签组及其组内标签，匹配组名、标签名、编码与说明。
 */
export function filterTagGroups(
  groups: readonly TagGroup[],
  rawKeyword: string,
): FilteredTagGroup[] {
  const keyword = rawKeyword.trim().toLowerCase();
  if (!keyword) {
    return groups.map((group) => ({ group, groupMatched: false, matchedTags: [] }));
  }

  return groups.flatMap((group) => {
    const groupMatched =
      includesKeyword(group.name, keyword) || includesKeyword(group.code, keyword);
    const matchedTags = (group.tags ?? []).filter(
      (tag) =>
        includesKeyword(tag.name, keyword) ||
        includesKeyword(tag.code, keyword) ||
        includesKeyword(tag.description, keyword),
    );
    if (!groupMatched && matchedTags.length === 0) return [];
    return [{ group, groupMatched, matchedTags }];
  });
}
