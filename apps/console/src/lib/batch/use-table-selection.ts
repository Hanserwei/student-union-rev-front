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
   * - 全部成功时清空所有选择；
   * - 存在失败项时仅保留失败项，便于人工核对原因或刷新后重试。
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
  const [selectionState, setSelectionState] = useState<{ resetKey: string; keys: string[] }>({
    resetKey,
    keys: [],
  });

  // Why: 通过对比 resetKey 在同一次渲染内即时归零，避免 useEffect 延迟导致的跨页旧选中闪烁。
  const rawKeys = selectionState.resetKey === resetKey ? selectionState.keys : [];

  const rowMap = new Map<string, T>();
  for (const row of rows) {
    const key = getRowKey(row);
    if (key) rowMap.set(key, row);
  }

  const selectedKeys: string[] = [];
  const selectedRows: T[] = [];
  for (const key of rawKeys) {
    const row = rowMap.get(key);
    if (row !== undefined) {
      selectedKeys.push(key);
      selectedRows.push(row);
    }
  }

  function setSelectedKeys(keys: string[]): void {
    setSelectionState({ resetKey, keys });
  }

  function clear(): void {
    setSelectionState({ resetKey, keys: [] });
  }

  function pruneSucceeded(result: BatchOperationResult): void {
    if (result.failedCount === 0) {
      setSelectionState({ resetKey, keys: [] });
      return;
    }
    const failedIds = new Set(
      result.items.filter((item) => item.status === "FAILED").map((item) => item.id),
    );
    setSelectionState((prev) => {
      if (prev.resetKey !== resetKey) return { resetKey, keys: [] };
      return {
        resetKey,
        keys: prev.keys.filter((key) => failedIds.has(key)),
      };
    });
  }

  return {
    selectedKeys,
    selectedRows,
    selectedCount: selectedRows.length,
    setSelectedKeys,
    clear,
    pruneSucceeded,
  };
}
