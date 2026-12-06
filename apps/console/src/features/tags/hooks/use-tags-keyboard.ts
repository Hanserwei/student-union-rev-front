import type { InputRef } from "antd";
import { type RefObject, useEffect, useState } from "react";
import type { FilteredTagGroup } from "../components/tag-filter";
import { hasActiveOverlay, isEditableEventTarget } from "../components/tag-helpers";

const COMPACT_LAYOUT_QUERY = "(max-width: 1023.98px)";

/** 监听视口宽度是否小于 1024px，用于在桌面主从分栏与窄屏下拉选择之间切换。 */
export function useCompactLayout(): boolean {
  const [compact, setCompact] = useState(
    () => typeof window !== "undefined" && window.matchMedia(COMPACT_LAYOUT_QUERY).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(COMPACT_LAYOUT_QUERY);
    const sync = (event: MediaQueryListEvent): void => setCompact(event.matches);
    setCompact(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return compact;
}

interface TagsKeyboardOptions {
  hasOverlay: boolean;
  visibleGroups: readonly FilteredTagGroup[];
  activeGroupId: string | undefined;
  searchInputRef: RefObject<InputRef | null>;
  onSelectGroup: (groupId: string) => void;
}

/**
 * 标签字典全局快捷键：⌘K/Ctrl+K 聚焦搜索框，↑/↓ 切换标签组。
 *
 * Why：输入态、拼音组合态（isComposing）、弹窗/抽屉开启或焦点位于拖拽手柄时自动让渡，避免误触发。
 */
export function useTagsKeyboard({
  hasOverlay,
  visibleGroups,
  activeGroupId,
  searchInputRef,
  onSelectGroup,
}: TagsKeyboardOptions): void {
  useEffect(() => {
    function handleWindowKeyDown(event: KeyboardEvent): void {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      if (hasOverlay || hasActiveOverlay()) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (isEditableEventTarget(event.target)) return;
      if (event.target instanceof HTMLElement && event.target.closest("[data-drag-handle]")) return;

      if ((event.key === "ArrowUp" || event.key === "ArrowDown") && visibleGroups.length > 1) {
        const currentIndex = visibleGroups.findIndex(
          (entry) => entry.group.id && entry.group.id === activeGroupId,
        );
        if (currentIndex === -1) return;
        const delta = event.key === "ArrowUp" ? -1 : 1;
        const nextEntry = visibleGroups[currentIndex + delta];
        if (!nextEntry?.group.id) return;
        event.preventDefault();
        onSelectGroup(nextEntry.group.id);
      }
    }

    window.addEventListener("keydown", handleWindowKeyDown);
    return () => window.removeEventListener("keydown", handleWindowKeyDown);
  }, [hasOverlay, visibleGroups, activeGroupId, searchInputRef, onSelectGroup]);
}
