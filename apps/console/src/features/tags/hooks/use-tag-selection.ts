import { getRouteApi } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { TagGroup } from "../api/tags";
import { type FilteredTagGroup, filterTagGroups } from "../components/tag-filter";

const route = getRouteApi("/admin/tags");

interface TagSelection {
  keyword: string;
  visibleGroups: FilteredTagGroup[];
  activeItem: FilteredTagGroup | undefined;
  selectGroup: (id: string) => void;
  changeKeyword: (value: string) => Promise<void>;
  selectAfterDeletion: (nextGroupId: string | undefined) => Promise<void>;
}

/** 字典筛选及分组选择随 URL 恢复；仅在最新查询成功后修正已失效的深链接。 */
export function useTagSelection(allGroups: TagGroup[], loaded: boolean): TagSelection {
  const { groupId, q } = route.useSearch();
  const navigate = route.useNavigate();
  const [typing, setTyping] = useState<{ value: string }>();
  const keyword = typing?.value ?? q ?? "";
  const trimmedKeyword = keyword.trim();
  const visibleGroups = filterTagGroups(allGroups, keyword);
  const activeItem =
    visibleGroups.find((item) => item.group.id && item.group.id === groupId) ?? visibleGroups[0];
  const staleGroupId =
    typing === undefined &&
    loaded &&
    Boolean(groupId) &&
    !visibleGroups.some(({ group }) => group.id === groupId);

  useEffect(() => {
    // 缓存的旧字典可能缺少刚创建的分组，须等本次读取完成后再修正深链接。
    if (!staleGroupId) return;
    const nextGroupId = trimmedKeyword ? visibleGroups[0]?.group.id : undefined;
    void navigate({
      search: (old) =>
        old.groupId === groupId && old.q === q ? { ...old, groupId: nextGroupId } : old,
      replace: true,
      resetScroll: false,
    });
  }, [staleGroupId, groupId, q, trimmedKeyword, visibleGroups, navigate]);

  function selectGroup(nextGroupId: string): void {
    void navigate({
      search: (old) => ({ ...old, groupId: nextGroupId }),
      resetScroll: false,
    });
  }

  async function changeKeyword(value: string): Promise<void> {
    // 路由守卫可能仍在读取会话。输入期间立即过滤，路由提交后由 URL 接管。
    const pending = { value };
    setTyping(pending);
    try {
      await navigate({
        search: (old) => ({ ...old, q: value || undefined }),
        replace: true,
        resetScroll: false,
      });
    } finally {
      setTyping((current) => (current === pending ? undefined : current));
    }
  }

  async function selectAfterDeletion(nextGroupId: string | undefined): Promise<void> {
    // 先完成路由切换再失效查询，避免刷新期间 staleGroupId 副作用把目标分组覆盖为空。
    await navigate({
      search: (old) =>
        old.groupId === groupId && old.q === q ? { ...old, groupId: nextGroupId } : old,
      replace: true,
    });
  }
  return { keyword, visibleGroups, activeItem, selectGroup, changeKeyword, selectAfterDeletion };
}
