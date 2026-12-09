import type { components } from "@student-union/api-client";
import { useState } from "react";

/** 后端统一的批量操作结果结构。 */
export type BatchOperationResult = components["schemas"]["BatchOperationResult"];

/** `useTableSelection` 的入参配置。 */
export interface UseTableSelectionOptions<T> {
  /** 当前页已渲染的行数据，用于将选中键映射到最新行记录。 */
  rows: readonly T[];
  /** 提取行唯一键（通常为后端 UUID）；返回空字符串的行不参与选中映射。 */
  getRowKey: (row: T) => string;
  /**
   * 列表上下文键（包含筛选条件、页码、页长、工作城市或模块维度）。
   * 任意上下文变化时立即清空选中。
   */
  resetKey: string;
}

/** 表格多选状态控制器。 */
export interface TableSelectionController<T> {
  /** 用作批量操作组件的 React key，使未提交的确认框随列表上下文一起重置。 */
  resetKey: string;
  /** 当前页已选中的行键值列表（仅包含当前页仍存在的行）。 */
  selectedKeys: readonly string[];
  /** 当前页已选中的完整行记录（始终反映最新一次查询的数据与版本号）。 */
  selectedRows: readonly T[];
  /** 当前已选中条数。 */
  selectedCount: number;
  /** 更新已选中的行键值。 */
  setSelectedKeys: (keys: string[]) => void;
  /** 清空全部已选项。 */
  clear: () => void;
  /**
   * 根据后端批量结果收敛选中项：
   * 清除本次请求中的成功项，保留仍可操作的失败项与请求发出后新选的其他记录。
   */
  pruneSucceeded: (result: BatchOperationResult) => void;
}

/**
 * 管理当前页表格多选状态与行记录映射。
 *
 * Why: 当筛选条件、页码、页长或工作城市变化时立即按 `resetKey` 清空选中，
 * 防止跨页盲操导致误删或误改用户当前视野之外的不可见记录。
 */
export function useTableSelection<T>({
  rows,
  getRowKey,
  resetKey,
}: UseTableSelectionOptions<T>): TableSelectionController<T> {
  const [selectionState, setSelectionState] = useState({
    resetKey,
    revision: 0,
    keys: [] as string[],
  });
  const { revision, keys } = selectionState;

  const rowMap = new Map<string, T>();
  for (const row of rows) {
    const key = getRowKey(row);
    if (key) rowMap.set(key, row);
  }

  const selectedKeys: string[] = [];
  const selectedRows: T[] = [];
  for (const key of keys) {
    const row = rowMap.get(key);
    if (row !== undefined) {
      selectedKeys.push(key);
      selectedRows.push(row);
    }
  }

  // 离开后再返回同一筛选也算新的一次选择，旧请求的回执只能更新提交时的那一轮。
  if (selectionState.resetKey !== resetKey) {
    setSelectionState({ resetKey, revision: revision + 1, keys: [] });
  } else if (selectedKeys.length !== keys.length) {
    setSelectionState({ ...selectionState, keys: selectedKeys });
  }

  function setSelectedKeys(keys: string[]): void {
    setSelectionState((current) =>
      current.revision === revision ? { ...current, keys } : current,
    );
  }

  function clear(): void {
    setSelectedKeys([]);
  }

  function pruneSucceeded(result: BatchOperationResult): void {
    const succeededIds = new Set(
      result.items.filter((item) => item.status === "SUCCEEDED").map((item) => item.id),
    );
    setSelectionState((current) =>
      current.revision === revision
        ? { ...current, keys: current.keys.filter((key) => !succeededIds.has(key)) }
        : current,
    );
  }

  return {
    resetKey,
    selectedKeys,
    selectedRows,
    selectedCount: selectedRows.length,
    setSelectedKeys,
    clear,
    pruneSucceeded,
  };
}
