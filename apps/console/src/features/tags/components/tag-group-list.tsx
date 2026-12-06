import { HolderOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Tag, Tooltip } from "antd";
import { type KeyboardEvent, type ReactElement, useId, useState } from "react";
import { moveOrderItem, moveOrderItemDown, moveOrderItemUp } from "../../../lib/order-list";
import type { TagGroup } from "../api/tags";
import { HighlightText } from "./highlight-text";
import type { FilteredTagGroup } from "./tag-filter";

interface TagGroupListProps {
  items: readonly FilteredTagGroup[];
  totalCount: number;
  activeGroupId: string | undefined;
  keyword: string;
  reorderDisabledReason?: string | undefined;
  reordering: boolean;
  onSelect: (groupId: string) => void;
  onReorder: (nextGroups: TagGroup[]) => void;
  onCreateGroup: () => void;
}

/**
 * 桌面端左侧标签组目录（固定 300px）：紧凑单行排布（名称、居中编码、数量徽标），支持拖拽与键盘排序。
 */
export function TagGroupList({
  items,
  totalCount,
  activeGroupId,
  keyword,
  reorderDisabledReason,
  reordering,
  onSelect,
  onReorder,
  onCreateGroup,
}: TagGroupListProps): ReactElement {
  const listId = useId();
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const searching = Boolean(keyword);
  const reorderDisabled = Boolean(reorderDisabledReason) || reordering;
  const groups = items.map((entry) => entry.group);

  function handleReorderKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    if (reorderDisabled) return;
    if (event.key === "ArrowUp" && index > 0) {
      event.preventDefault();
      event.stopPropagation();
      onReorder(moveOrderItemUp(groups, index));
    } else if (event.key === "ArrowDown" && index < groups.length - 1) {
      event.preventDefault();
      event.stopPropagation();
      onReorder(moveOrderItemDown(groups, index));
    }
  }

  return (
    <aside className="flex w-[300px] shrink-0 flex-col overflow-hidden rounded-xl border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-bg-container)]">
      <div className="flex items-center justify-between border-b border-[var(--ant-color-border-secondary)] px-4 py-3">
        <span className="text-[14px] font-medium text-[var(--ant-color-text-secondary)]">
          标签组
        </span>
        <span className="text-[13px] tabular-nums text-[var(--ant-color-text-tertiary)]">
          {searching ? `${items.length} / ${totalCount}` : `共 ${totalCount} 组`}
        </span>
      </div>

      <nav aria-label="标签组目录" className="p-2">
        <ol className="m-0 grid list-none gap-1 p-0">
          {items.map(({ group, groupMatched, matchedTags }, index) => {
            const selected = Boolean(group.id && group.id === activeGroupId);
            const count = group.tags?.length ?? 0;
            const title = group.name ?? group.code ?? "标签组";
            const descriptionId = `${listId}-${index}`;
            const isDragging = draggingIndex === index;
            const isDropTarget =
              overIndex === index && draggingIndex !== null && draggingIndex !== index;

            const handleButton = (
              <button
                type="button"
                data-drag-handle="true"
                disabled={reorderDisabled}
                aria-label={`调整标签组 ${title} 的顺序`}
                onKeyDown={(event) => handleReorderKeyDown(event, index)}
                className={[
                  "flex h-9 w-7 shrink-0 items-center justify-center rounded-md border-0 bg-transparent text-[var(--ant-color-text-tertiary)] transition-opacity",
                  reorderDisabled
                    ? "cursor-not-allowed opacity-0 group-hover/item:opacity-45 group-focus-within/item:opacity-45"
                    : "cursor-grab opacity-0 hover:text-[var(--ant-color-text)] active:cursor-grabbing group-hover/item:opacity-100 group-focus-within/item:opacity-100 focus-visible:opacity-100",
                ].join(" ")}
              >
                <HolderOutlined className="text-[16px]" aria-hidden="true" />
              </button>
            );

            return (
              <li
                key={group.id ?? group.code}
                draggable={!reorderDisabled}
                onDragStart={(event) => {
                  if (reorderDisabled || !group.id) return;
                  setDraggingIndex(index);
                  setOverIndex(index);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", group.id);
                }}
                onDragOver={(event) => {
                  if (reorderDisabled || draggingIndex === null) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (overIndex !== index) setOverIndex(index);
                }}
                onDrop={(event) => {
                  if (reorderDisabled || draggingIndex === null) return;
                  event.preventDefault();
                  if (draggingIndex !== index) {
                    onReorder(moveOrderItem(groups, draggingIndex, index));
                  }
                  setDraggingIndex(null);
                  setOverIndex(null);
                }}
                onDragEnd={() => {
                  setDraggingIndex(null);
                  setOverIndex(null);
                }}
                className={[
                  "group/item flex items-center rounded-lg pr-2 transition-colors",
                  selected
                    ? "bg-[var(--ant-color-primary-bg)]"
                    : "hover:bg-[var(--ant-color-fill-quaternary)]",
                  isDropTarget ? "ring-2 ring-[var(--ant-color-primary)]" : "",
                  isDragging ? "opacity-50" : !group.enabled ? "opacity-65" : "",
                ].join(" ")}
              >
                <Tooltip title={reorderDisabledReason ?? "拖拽或聚焦后按 Alt+↑/↓ 调整顺序"}>
                  <span className="inline-flex shrink-0">{handleButton}</span>
                </Tooltip>

                <button
                  type="button"
                  disabled={!group.id}
                  aria-label={title}
                  aria-describedby={`${descriptionId}-code ${descriptionId}-state`}
                  aria-current={selected ? "true" : undefined}
                  onClick={() => {
                    if (group.id) onSelect(group.id);
                  }}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-0 bg-transparent py-1.5 pr-1 text-left focus-visible:outline-none"
                >
                  <span
                    className={[
                      "shrink-0 max-w-[44%] truncate text-[15px] leading-6 font-medium",
                      selected ? "text-[var(--ant-color-primary)]" : "text-[var(--ant-color-text)]",
                    ].join(" ")}
                  >
                    <HighlightText text={title} keyword={keyword} />
                  </span>

                  <span
                    id={`${descriptionId}-code`}
                    className="min-w-0 flex-1 truncate text-center font-mono text-[13px] leading-5 text-[var(--ant-color-text-secondary)]"
                  >
                    <HighlightText text={group.code ?? ""} keyword={keyword} />
                  </span>

                  <span id={`${descriptionId}-state`} className="flex shrink-0 items-center gap-1">
                    {searching && (
                      <Tag variant="filled" color="processing" className="m-0! text-[12px]!">
                        {groupMatched ? "分组匹配" : `匹配 ${matchedTags.length} 项`}
                      </Tag>
                    )}
                    {!group.enabled && (
                      <Tag variant="filled" color="default" className="m-0! text-[12px]!">
                        已停用
                      </Tag>
                    )}
                    <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--ant-color-fill-tertiary)] px-1.5 py-0.5 text-[13px] leading-tight font-medium tabular-nums text-[var(--ant-color-text-secondary)]">
                      {count}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="border-t border-[var(--ant-color-border-secondary)] p-3">
        <Button
          type="dashed"
          block
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          className="h-10! rounded-lg! text-[15px]!"
          onClick={onCreateGroup}
        >
          新建标签组
        </Button>
      </div>
    </aside>
  );
}
