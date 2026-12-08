import { HolderOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Card, Tag, Tooltip } from "antd";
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
    <aside className="w-[300px] shrink-0">
      <Card
        size="small"
        title={
          <span className="tabular-nums">
            标签组（{searching ? `${items.length} / ${totalCount}` : totalCount}）
          </span>
        }
        styles={{ body: { padding: 0 } }}
      >
        <nav aria-label="标签组目录" className="p-2">
          <ol className="m-0 grid grid-cols-1 list-none gap-0.5 p-0">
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
                  disabled={Boolean(reorderDisabledReason)}
                  aria-disabled={reorderDisabled}
                  aria-label={`调整标签组 ${title} 的顺序`}
                  aria-keyshortcuts="ArrowUp ArrowDown"
                  onKeyDown={(event) => handleReorderKeyDown(event, index)}
                  className={[
                    "touch-target flex h-8 w-7 shrink-0 items-center justify-center rounded border-0 bg-transparent text-[var(--ant-color-text-tertiary)] transition-opacity",
                    reorderDisabled
                      ? "cursor-not-allowed opacity-0 group-hover/item:opacity-45 group-focus-within/item:opacity-45"
                      : "cursor-grab opacity-0 hover:text-[var(--ant-color-text)] active:cursor-grabbing group-hover/item:opacity-100 group-focus-within/item:opacity-100 focus-visible:opacity-100",
                  ].join(" ")}
                >
                  <HolderOutlined className="text-sm" aria-hidden="true" />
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
                    "group/item flex items-center rounded-md pr-2 transition-colors",
                    selected
                      ? "bg-[var(--ant-color-primary-bg)]"
                      : "hover:bg-[var(--ant-color-fill-tertiary)]",
                    isDropTarget ? "ring-1 ring-[var(--ant-color-primary)]" : "",
                    isDragging ? "opacity-50" : !group.enabled ? "opacity-65" : "",
                  ].join(" ")}
                >
                  {reorderDisabledReason ? (
                    <Tooltip title={reorderDisabledReason}>
                      <span className="inline-flex shrink-0">{handleButton}</span>
                    </Tooltip>
                  ) : (
                    handleButton
                  )}

                  <button
                    type="button"
                    disabled={!group.id}
                    aria-label={title}
                    aria-describedby={`${descriptionId}-code ${descriptionId}-state`}
                    aria-current={selected ? "true" : undefined}
                    onClick={() => {
                      if (group.id) onSelect(group.id);
                    }}
                    className="touch-target grid min-w-0 flex-1 cursor-pointer grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 rounded border-0 bg-transparent py-1.5 pr-1 text-left focus-visible:outline-2 focus-visible:outline-[var(--ant-color-primary)]"
                  >
                    <span
                      className={[
                        "truncate text-sm font-medium",
                        selected
                          ? "text-[var(--ant-color-primary)]"
                          : "text-[var(--ant-color-text)]",
                      ].join(" ")}
                    >
                      <HighlightText text={title} keyword={keyword} />
                    </span>

                    <span
                      id={`${descriptionId}-code`}
                      className="truncate text-center font-mono text-xs text-[var(--ant-color-text-secondary)]"
                    >
                      <HighlightText text={group.code ?? ""} keyword={keyword} />
                    </span>

                    <span
                      id={`${descriptionId}-state`}
                      className="flex shrink-0 items-center gap-1"
                    >
                      {searching && (
                        <Tag variant="filled" color="processing" className="m-0!">
                          {groupMatched ? "分组匹配" : `匹配 ${matchedTags.length} 项`}
                        </Tag>
                      )}
                      {!group.enabled && (
                        <Tag variant="filled" color="default" className="m-0!">
                          已停用
                        </Tag>
                      )}
                      <span className="text-xs tabular-nums text-[var(--ant-color-text-secondary)]">
                        {count}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="border-t border-[var(--ant-color-border-secondary)] p-2.5">
          <Button
            type="dashed"
            className="touch-target"
            block
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={onCreateGroup}
          >
            新建标签组
          </Button>
        </div>
      </Card>
    </aside>
  );
}
