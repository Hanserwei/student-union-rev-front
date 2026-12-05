import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import {
  Button,
  Empty,
  Skeleton,
  Table,
  type TableColumnsType,
  type TablePaginationConfig,
} from "antd";
import { type ReactElement, type ReactNode, useId } from "react";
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

export function DataTable<T extends object>({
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
  // 为分页条数选择器显式提供唯一 id，避免 @rc-component/util 在测试环境下退化为重复的 "test-id"
  // 从而劫持后续 Modal / Drawer 的 aria-labelledby 解析。
  const sizeChangerId = useId();
  if (error) return <ProblemNotice error={error} onRetry={onRetry} />;

  const tableColumns: TableColumnsType<T> = columns.map((column) => ({
    key: column.id ?? column.header,
    title: column.header,
    render: (_value, record) => column.cell(record),
  }));

  const paginationConfig: TablePaginationConfig | false = pagination
    ? {
        // 对外契约沿用后端 0-based page，此处桥接为 Ant Design 1-based current 与估算 total。
        current: pagination.page + 1,
        pageSize: pagination.size,
        total: Math.max(1, pagination.totalPages) * pagination.size,
        showSizeChanger: { id: sizeChangerId },
        pageSizeOptions: Array.from(new Set([10, 20, 50, pagination.size])).sort((a, b) => a - b),
        size: "small",
        showTotal: () => `第 ${pagination.page + 1} / ${Math.max(1, pagination.totalPages)} 页`,
        onChange: (nextPage, nextSize) => {
          if (nextSize !== pagination.size) pagination.onChange(0, nextSize);
          else pagination.onChange(nextPage - 1, nextSize);
        },
        itemRender: (_page, type, originalElement) => {
          if (type === "prev") {
            return (
              <Button
                type="text"
                size="small"
                disabled={pagination.page <= 0}
                aria-label="上一页"
                icon={<LeftOutlined aria-hidden="true" />}
              />
            );
          }
          if (type === "next") {
            return (
              <Button
                type="text"
                size="small"
                disabled={pagination.page + 1 >= pagination.totalPages}
                aria-label="下一页"
                icon={<RightOutlined aria-hidden="true" />}
              />
            );
          }
          return originalElement;
        },
      }
    : false;

  return (
    /* CSS Grid 子项默认 min-width: auto，包裹 min-w-0 防止 Ant Design Table 的横向滚动宽度撑破整页容器。 */
    <div className="w-full min-w-0">
      <Table<T>
        size="small"
        columns={tableColumns}
        dataSource={rows}
        rowKey={(record) => String(rowKey(record))}
        loading={Boolean(loading)}
        scroll={{ x: "max-content" }}
        pagination={paginationConfig}
        locale={{
          // 加载期间不提前展示空态文案，避免界面闪烁及异步等待提前命中空态文本。
          emptyText: loading ? (
            <Skeleton active paragraph={{ rows: 3 }} title={false} />
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={emptyText ?? "没有符合条件的记录"}
            >
              <Button size="small" onClick={onReset ?? onRetry}>
                {onReset ? "清空筛选" : "刷新列表"}
              </Button>
            </Empty>
          ),
        }}
        {...(onRowClick
          ? {
              onRow: (record) => ({
                className: "cursor-pointer",
                onClick: (event) => {
                  // 行内链接、复制等按钮保留各自的行为，选中文本也不会误开详情。
                  if (
                    event.target instanceof Element &&
                    event.currentTarget.contains(event.target) &&
                    !event.target.closest("a, button, input, select, textarea, label") &&
                    !window.getSelection()?.toString()
                  ) {
                    onRowClick(record);
                  }
                },
              }),
            }
          : {})}
      />
    </div>
  );
}
