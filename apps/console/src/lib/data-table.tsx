import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import {
  Button,
  Empty,
  Skeleton,
  Table,
  type TableColumnsType,
  type TablePaginationConfig,
} from "antd";
import { type ReactElement, type ReactNode, useEffect, useEffectEvent, useId } from "react";
import { catalogPageCount } from "./catalog-search";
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
  /** 可选的行样式回调，用于主从分栏等场景高亮当前选中行。 */
  rowClassName?: (row: T) => string;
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
    totalElements: number | undefined;
    revalidating: boolean;
    onChange: (page: number, size: number, replace: boolean) => void;
  };
}

export function DataTable<T extends object>({
  columns,
  rows,
  rowKey,
  rowClassName,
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
  const requestedPage = pagination?.page ?? 0;
  const size = pagination?.size ?? 1;
  const total = pagination?.totalElements;
  // 总数为可选字段。缺省时保留已到达的页码，满页时允许继续向后取一页。
  const reachable = total ?? (requestedPage + (rows.length === size ? 2 : 1)) * size;
  const pageCount = Math.max(1, catalogPageCount(reachable, size));
  const page = Math.min(requestedPage, pageCount - 1);
  const correctPage =
    total !== undefined &&
    !pagination?.revalidating &&
    !loading &&
    !error &&
    page !== requestedPage;
  const replacePage = useEffectEvent((next: number) => {
    pagination?.onChange(next, pagination.size, true);
  });
  useEffect(() => {
    // 后台重取期间缓存的总数可能已过期。等待当前响应后替换历史项，后退不会再次进入无效页。
    if (correctPage) replacePage(page);
  }, [correctPage, page]);
  if (error) return <ProblemNotice error={error} onRetry={onRetry} />;

  const tableColumns: TableColumnsType<T> = columns.map((column) => ({
    key: column.id ?? column.header,
    title: column.header,
    render: (_value, record) => column.cell(record),
  }));

  const paginationConfig: TablePaginationConfig | false =
    pagination && (!loading || total !== undefined)
      ? {
          // 后端页码从 0 开始，分页器只展示允许的最大 offset 以内的记录。
          current: page + 1,
          pageSize: pagination.size,
          total: Math.min(reachable, pageCount * size),
          showSizeChanger: { id: sizeChangerId },
          pageSizeOptions: Array.from(new Set([10, 20, 50, pagination.size])).sort((a, b) => a - b),
          size: "small",
          showTotal: () =>
            total === undefined ? `第 ${page + 1} 页` : `第 ${page + 1} / ${pageCount} 页`,
          onChange: (nextPage, nextSize) => {
            pagination.onChange(nextSize !== pagination.size ? 0 : nextPage - 1, nextSize, false);
          },
          itemRender: (_page, type, originalElement) => {
            if (type === "prev") {
              return (
                <Button
                  type="text"
                  size="small"
                  disabled={page <= 0}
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
                  disabled={page + 1 >= pageCount}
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
        {...(rowClassName ? { rowClassName } : {})}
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
