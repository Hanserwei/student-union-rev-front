import { Button, Select, Skeleton } from "@student-union/ui";
import { type RowData, useTable } from "@tanstack/react-table";
import { Inbox } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { ProblemNotice } from "./problem-notice";

export interface TableColumn<T> {
  /** 同名或空表头须显式指定稳定的列标识。 */
  id?: string;
  header: string;
  cell: (row: T) => ReactNode;
}
interface TableProps<T> {
  columns: readonly TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  /** 支持点击行内空白区域，键盘访问由同一行的详情链接或按钮提供。 */
  onRowClick?: (row: T) => void;
  loading?: boolean;
  error?: unknown;
  onRetry: () => void;
  emptyText?: string;
  onReset?: () => void;
  pagination?: {
    page: number;
    size: number;
    totalPages: number;
    onChange: (page: number, size: number) => void;
  };
}

export function DataTable<T extends RowData>({
  columns,
  rows,
  rowKey,
  onRowClick,
  loading,
  error,
  onRetry,
  emptyText,
  onReset,
  pagination,
}: TableProps<T>): ReactElement {
  const table = useTable({
    features: {},
    data: rows,
    getRowId: (row) => String(rowKey(row)),
    columns: columns.map(({ id, header }) => ({ id: id ?? header, header })),
  });
  if (error) return <ProblemNotice error={error} onRetry={onRetry} />;
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums" aria-busy={loading}>
          <thead className="border-b border-border/75 bg-muted/45 text-xs text-muted-foreground">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((head) => (
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-2.5 font-semibold tracking-wide"
                    key={head.id}
                  >
                    <table.FlexRender header={head} />
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading
              ? ["first", "second", "third"].map((key) => (
                  <tr key={key}>
                    <td colSpan={columns.length} className="p-3">
                      <Skeleton className="h-5" />
                    </td>
                  </tr>
                ))
              : table.getRowModel().rows.map((row) => (
                  <tr
                    className={
                      onRowClick
                        ? "cursor-pointer transition-colors hover:bg-primary-soft/50"
                        : "transition-colors hover:bg-muted/30"
                    }
                    key={row.id}
                    onClick={
                      onRowClick &&
                      ((event) => {
                        // 行内链接、复制等按钮保留各自的行为，选中文本也不会误开详情。
                        if (
                          event.target instanceof Element &&
                          event.currentTarget.contains(event.target) &&
                          !event.target.closest("a, button, input, select, textarea, label") &&
                          !window.getSelection()?.toString()
                        ) {
                          onRowClick(row.original);
                        }
                      })
                    }
                  >
                    {columns.map((column) => (
                      <td
                        key={column.id ?? column.header}
                        className="max-w-sm px-4 py-2.5 wrap-anywhere"
                      >
                        {column.cell(row.original)}
                      </td>
                    ))}
                  </tr>
                ))}
            {!loading && rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  <div className="mx-auto mb-3 grid size-10 place-items-center rounded-full bg-surface-subtle ring-1 ring-border/65">
                    <Inbox size={19} aria-hidden="true" />
                  </div>
                  {emptyText ?? "没有符合条件的记录"}
                  <div className="mt-2">
                    <Button variant="ghost" onClick={onReset ?? onRetry}>
                      {onReset ? "清空筛选" : "刷新列表"}
                    </Button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pagination && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/75 bg-surface-subtle/50 px-4 py-2 text-xs text-muted-foreground">
          <div className="mr-auto flex items-center gap-2">
            <span>每页条数</span>
            <Select
              aria-label="每页条数"
              className="w-auto min-w-16"
              value={String(pagination.size)}
              onValueChange={(value) => pagination.onChange(0, Number(value))}
              options={Array.from(new Set([10, 20, 50, pagination.size]))
                .sort((a, b) => a - b)
                .map((size) => ({ value: String(size), label: String(size) }))}
            />
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={pagination.page <= 0}
            onClick={() => pagination.onChange(pagination.page - 1, pagination.size)}
          >
            上一页
          </Button>
          <span className="tabular-nums">
            第 {pagination.page + 1} / {Math.max(1, pagination.totalPages)} 页
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={pagination.page + 1 >= pagination.totalPages}
            onClick={() => pagination.onChange(pagination.page + 1, pagination.size)}
          >
            下一页
          </Button>
        </div>
      )}
    </div>
  );
}
