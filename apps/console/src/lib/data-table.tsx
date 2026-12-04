import { Button, Skeleton } from "@student-union/ui";
import { type RowData, useTable } from "@tanstack/react-table";
import { Inbox } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { ProblemNotice } from "./problem-notice";

export interface TableColumn<T> {
  header: string;
  cell: (row: T) => ReactNode;
}
interface TableProps<T> {
  columns: readonly TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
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
    columns: columns.map(({ header }) => ({ id: header, header })),
  });
  if (error) return <ProblemNotice error={error} onRetry={onRetry} />;
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" aria-busy={loading}>
          <thead className="border-b bg-muted/60 text-xs text-muted-foreground">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((head) => (
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium" key={head.id}>
                    <table.FlexRender header={head} />
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y">
            {loading
              ? ["first", "second", "third"].map((key) => (
                  <tr key={key}>
                    <td colSpan={columns.length} className="p-3">
                      <Skeleton className="h-5" />
                    </td>
                  </tr>
                ))
              : table.getRowModel().rows.map((row) => (
                  <tr className="hover:bg-muted/30" key={row.id}>
                    {columns.map((column) => (
                      <td key={column.header} className="max-w-sm px-4 py-3 wrap-anywhere">
                        {column.cell(row.original)}
                      </td>
                    ))}
                  </tr>
                ))}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="p-7 text-center text-muted-foreground">
                  <Inbox className="mx-auto mb-2" size={20} aria-hidden="true" />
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
        <div className="flex flex-wrap items-center justify-end gap-3 border-t px-4 py-2 text-xs">
          <label>
            每页条数{" "}
            <select
              value={pagination.size}
              onChange={(event) => pagination.onChange(0, Number(event.target.value))}
            >
              {Array.from(new Set([10, 20, 50, pagination.size]))
                .sort((a, b) => a - b)
                .map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
            </select>
          </label>
          <Button
            size="sm"
            variant="outline"
            disabled={pagination.page <= 0}
            onClick={() => pagination.onChange(pagination.page - 1, pagination.size)}
          >
            上一页
          </Button>
          <span>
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
