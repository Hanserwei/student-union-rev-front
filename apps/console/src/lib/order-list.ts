import type { components } from "@student-union/api-client";
import type { ReactNode } from "react";

/** 通用排序列表的单条可排记录，屏蔽具体业务实体的字段差异。 */
export interface ReorderableItem {
  key: string;
  title: string;
  subtitle?: string | undefined;
  badge?: ReactNode | undefined;
  /** 记录当前持久化的排序权重，用于展示“原序 -> 新序”。 */
  currentOrder: number;
  /** 独立聚合提交排序时附带的乐观锁版本；按父资源版本整体提交（如实拍）可省略。 */
  version?: number | undefined;
}

/** 排序结果项：按最终展示位置生成从 0 开始的连续目标序号。 */
export interface OrderedResultItem<T extends ReorderableItem = ReorderableItem> {
  item: T;
  sortOrder: number;
  previousOrder: number;
  moved: boolean;
}

/** 将数组元素从 fromIndex 移动到 toIndex，越界或同位时保持原有顺序。 */
export function moveOrderItem<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) return [...items];
  next.splice(toIndex, 0, moved);
  return next;
}

export function moveOrderItemUp<T>(items: readonly T[], index: number): T[] {
  return moveOrderItem(items, index, index - 1);
}

export function moveOrderItemDown<T>(items: readonly T[], index: number): T[] {
  return moveOrderItem(items, index, index + 1);
}

export function moveOrderItemToTop<T>(items: readonly T[], index: number): T[] {
  return moveOrderItem(items, index, 0);
}

export function moveOrderItemToBottom<T>(items: readonly T[], index: number): T[] {
  return moveOrderItem(items, index, items.length - 1);
}

/** 统计相对初始排列发生位置移动的条目数量。 */
export function countMovedOrderItems(
  items: readonly { key: string }[],
  initialKeys: readonly string[],
): number {
  let moved = 0;
  for (let index = 0; index < items.length; index += 1) {
    if (items[index]?.key !== initialKeys[index]) moved += 1;
  }
  return moved;
}

/** 判断当前排列顺序是否与初始顺序不同。 */
export function hasOrderChanged(
  items: readonly { key: string }[],
  initialKeys: readonly string[],
): boolean {
  if (items.length !== initialKeys.length) return true;
  return countMovedOrderItems(items, initialKeys) > 0;
}

/** 根据最终顺序生成连续 0..n-1 的目标序号结果，供各业务模块组装 PATCH 请求体。 */
export function buildOrderedResults<T extends ReorderableItem>(
  items: readonly T[],
  initialKeys: readonly string[],
): OrderedResultItem<T>[] {
  return items.map((item, sortOrder) => ({
    item,
    sortOrder,
    previousOrder: item.currentOrder,
    moved: initialKeys[sortOrder] !== item.key,
  }));
}

/** 将标准 UUID 主键实体的排序结果转换为后端 OrderRequest 所需的 items 结构。 */
export function toOrderItems(
  results: readonly OrderedResultItem<ReorderableItem & { version: number }>[],
): components["schemas"]["OrderItem"][] {
  return results.map(({ item, sortOrder }) => ({
    id: item.key,
    expectedVersion: item.version,
    sortOrder,
  }));
}
