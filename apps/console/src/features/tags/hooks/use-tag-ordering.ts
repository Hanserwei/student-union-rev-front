import { useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { type RowUpdates, useRowUpdates } from "../../../lib/use-row-updates";
import {
  reorderTagGroups,
  reorderTags,
  type Tag,
  type TagGroup,
  tagGroupOptions,
} from "../api/tags";

type OrderRow = Pick<Tag, "id" | "version">;
export const groupOrderKey = "tag-groups";

export interface TagOrdering {
  groups: TagGroup[];
  orders: RowUpdates<readonly OrderRow[]>;
  reorderGroups: (groups: TagGroup[]) => Promise<void>;
  reorderGroupTags: (groupId: string, tags: Tag[]) => Promise<void>;
}

function previewOrder<T extends OrderRow & { sortOrder: number }>(
  rows: T[],
  pending: readonly OrderRow[] | undefined,
): T[] {
  if (!pending) return rows;
  const positions = new Map(pending.map((item, index) => [item.id, index]));
  return rows
    .map((row) => {
      const sortOrder = row.id ? positions.get(row.id) : undefined;
      return sortOrder === undefined ? row : { ...row, sortOrder };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/** 排序草稿按作用域叠加到当前字典上。请求失败时只移除本次预览，其他行的写回执仍然有效。 */
export function useTagOrdering(
  groups: TagGroup[],
  showUndo: (label: string, undo: () => Promise<void>) => void,
): TagOrdering {
  const cache = useQueryClient();
  const { message } = App.useApp();
  const orders = useRowUpdates<readonly OrderRow[]>();
  const queryKey = tagGroupOptions().queryKey;

  async function reorder(
    groupId: string | null,
    next: readonly OrderRow[],
    allowUndo: boolean,
  ): Promise<void> {
    const key = groupId ?? groupOrderKey;
    await orders.submit(key, next, async () => {
      const previous = cache.getQueryData(queryKey) ?? [];
      const previousRows = groupId
        ? (previous.find((g) => g.id === groupId)?.tags ?? [])
        : previous;
      const items = next.map(({ id, version }, sortOrder) => {
        if (!id) throw new Error("条目缺少标识，请刷新标签字典。");
        return { id, expectedVersion: version, sortOrder };
      });
      const returned = groupId ? await reorderTags(groupId, items) : await reorderTagGroups(items);
      // 分组排序回执内嵌的标签可能已被并行修改，重新读取字典以保留两种写入的最终结果。
      await cache.invalidateQueries({ queryKey });
      if (allowUndo) {
        const latest = new Map(returned.map((row) => [row.id, row.version]));
        const original = previousRows.flatMap(({ id }) => {
          const version = latest.get(id);
          return id && version !== undefined ? [{ id, version }] : [];
        });
        if (original.length === next.length) {
          showUndo(groupId ? "已调整标签顺序" : "已调整标签组顺序", () =>
            reorder(groupId, original, false),
          );
        }
      } else {
        message.success("已恢复原顺序");
      }
    });
  }

  const orderedGroups = previewOrder(groups, orders.get(groupOrderKey)?.pending);
  return {
    groups: orderedGroups.map((group) => {
      const pending = orders.get(group.id)?.pending;
      return pending ? { ...group, tags: previewOrder(group.tags ?? [], pending) } : group;
    }),
    orders,
    reorderGroups: (rows) => reorder(null, rows, true),
    reorderGroupTags: (groupId, rows) => reorder(groupId, rows, true),
  };
}
