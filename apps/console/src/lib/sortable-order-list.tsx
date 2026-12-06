import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  HolderOutlined,
  VerticalAlignBottomOutlined,
  VerticalAlignTopOutlined,
} from "@ant-design/icons";
import { Button, Empty, Space, Tag, Typography } from "antd";
import { type KeyboardEvent, type ReactElement, useState } from "react";
import {
  hasOrderChanged,
  moveOrderItem,
  moveOrderItemDown,
  moveOrderItemToBottom,
  moveOrderItemToTop,
  moveOrderItemUp,
  type ReorderableItem,
} from "./order-list";

export interface SortableOrderListProps<T extends ReorderableItem> {
  items: readonly T[];
  initialKeys: readonly string[];
  onChange: (next: T[]) => void;
  disabled?: boolean | undefined;
  emptyDescription?: string | undefined;
  /** 可选自定义序号标签前缀，默认使用“原序 / 新序”。 */
  orderLabel?: string | undefined;
}

/**
 * 轻量无障碍拖拽排序列表：同时支持原生 HTML5 拖拽把手、键盘方向键与置顶/上移/下移/置底按钮，
 * 并直观对比每条记录的“原序 -> 新序”。
 */
export function SortableOrderList<T extends ReorderableItem>({
  items,
  initialKeys,
  onChange,
  disabled = false,
  emptyDescription = "暂无可排序条目",
  orderLabel,
}: SortableOrderListProps<T>): ReactElement {
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  if (items.length === 0) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyDescription} />;
  }

  const changed = hasOrderChanged(items, initialKeys);
  const previousLabel = orderLabel ? `原${orderLabel}` : "原序";
  const nextLabel = orderLabel ? `新${orderLabel}` : "新序";

  function handleHandleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    if (disabled) return;
    if (event.key === "ArrowUp" && index > 0) {
      event.preventDefault();
      onChange(moveOrderItemUp(items, index));
    } else if (event.key === "ArrowDown" && index < items.length - 1) {
      event.preventDefault();
      onChange(moveOrderItemDown(items, index));
    } else if (event.key === "Home" && index > 0) {
      event.preventDefault();
      onChange(moveOrderItemToTop(items, index));
    } else if (event.key === "End" && index < items.length - 1) {
      event.preventDefault();
      onChange(moveOrderItemToBottom(items, index));
    }
  }

  return (
    <ol aria-label="排序列表" className="m-0 grid list-none gap-2 p-0">
      {items.map((item, index) => {
        const isFirst = index === 0;
        const isLast = index === items.length - 1;
        const moved = initialKeys[index] !== item.key;
        const orderChanged = changed && (moved || item.currentOrder !== index);
        const isDragging = draggingIndex === index;
        const isDropTarget =
          overIndex === index && draggingIndex !== null && draggingIndex !== index;

        return (
          <li
            key={item.key}
            draggable={!disabled}
            onDragStart={(event) => {
              if (disabled) return;
              setDraggingIndex(index);
              setOverIndex(index);
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", item.key);
            }}
            onDragOver={(event) => {
              if (disabled || draggingIndex === null) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              if (overIndex !== index) setOverIndex(index);
            }}
            onDrop={(event) => {
              if (disabled || draggingIndex === null) return;
              event.preventDefault();
              if (draggingIndex !== index) {
                onChange(moveOrderItem(items, draggingIndex, index));
              }
              setDraggingIndex(null);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDraggingIndex(null);
              setOverIndex(null);
            }}
            className={[
              "flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors",
              isDropTarget
                ? "border-[var(--ant-color-primary)] bg-[var(--ant-color-primary-bg)]"
                : moved
                  ? "border-[var(--ant-color-primary-border)] bg-[var(--ant-color-bg-container)]"
                  : "border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-bg-container)]",
              isDragging ? "opacity-50" : "",
            ].join(" ")}
          >
            <button
              type="button"
              disabled={disabled}
              aria-label={`拖拽或使用方向键调整 ${item.title} 的顺序`}
              title="拖拽或按上下方向键调整顺序"
              onKeyDown={(event) => handleHandleKeyDown(event, index)}
              className="flex shrink-0 cursor-grab items-center justify-center rounded border-0 bg-transparent p-1 text-[var(--ant-color-text-tertiary)] hover:text-[var(--ant-color-text)] active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
            >
              <HolderOutlined aria-hidden="true" />
            </button>

            <Tag variant="filled" className="m-0! shrink-0 font-mono text-xs tabular-nums">
              #{index + 1}
            </Tag>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Typography.Text strong className="truncate">
                  {item.title}
                </Typography.Text>
                {item.badge}
              </div>
              {item.subtitle && (
                <Typography.Text type="secondary" className="block truncate text-xs">
                  {item.subtitle}
                </Typography.Text>
              )}
            </div>

            <Tag
              variant="filled"
              {...(orderChanged ? { color: "processing" as const } : {})}
              className="m-0! shrink-0 font-mono text-xs tabular-nums"
            >
              {orderChanged
                ? `${previousLabel} ${item.currentOrder} → ${nextLabel} ${index}`
                : `${previousLabel} ${item.currentOrder}`}
            </Tag>

            <Space size={2} className="shrink-0">
              <Button
                htmlType="button"
                type="text"
                size="small"
                icon={<VerticalAlignTopOutlined aria-hidden="true" />}
                aria-label={`置顶 ${item.title}`}
                title="置顶"
                disabled={disabled || isFirst}
                onClick={() => onChange(moveOrderItemToTop(items, index))}
              />
              <Button
                htmlType="button"
                type="text"
                size="small"
                icon={<ArrowUpOutlined aria-hidden="true" />}
                aria-label={`上移 ${item.title}`}
                title="上移"
                disabled={disabled || isFirst}
                onClick={() => onChange(moveOrderItemUp(items, index))}
              />
              <Button
                htmlType="button"
                type="text"
                size="small"
                icon={<ArrowDownOutlined aria-hidden="true" />}
                aria-label={`下移 ${item.title}`}
                title="下移"
                disabled={disabled || isLast}
                onClick={() => onChange(moveOrderItemDown(items, index))}
              />
              <Button
                htmlType="button"
                type="text"
                size="small"
                icon={<VerticalAlignBottomOutlined aria-hidden="true" />}
                aria-label={`置底 ${item.title}`}
                title="置底"
                disabled={disabled || isLast}
                onClick={() => onChange(moveOrderItemToBottom(items, index))}
              />
            </Space>
          </li>
        );
      })}
    </ol>
  );
}
