import { HolderOutlined, StarFilled, StarOutlined } from "@ant-design/icons";
import { Button, Switch, Tooltip } from "antd";
import type { DragEvent, KeyboardEvent, ReactElement } from "react";
import type { RowUpdates } from "../../../lib/use-row-updates";
import type { TagFlag, Tag as TagItem, TagToggle } from "../api/tags";
import { HighlightText } from "./highlight-text";
import { TagReferencePill } from "./tag-reference-pill";
import { TagRowMenu } from "./tag-row-menu";

interface TagRowProps {
  tag: TagItem;
  index: number;
  totalCount: number;
  groupId: string | undefined;
  keyword: string;
  updates: RowUpdates<TagToggle>;
  reorderDisabled: boolean;
  reorderDisabledReason?: string | undefined;
  isDragging: boolean;
  isDropTarget: boolean;
  onDragStart: (event: DragEvent<HTMLLIElement>, index: number) => void;
  onDragOver: (event: DragEvent<HTMLLIElement>, index: number) => void;
  onDrop: (event: DragEvent<HTMLLIElement>, index: number) => void;
  onDragEnd: () => void;
  onMove: (index: number, direction: "up" | "down") => void;
  onToggle: (tag: TagItem, field: TagFlag, checked: boolean) => void;
  onEdit: (tag: TagItem) => void;
  onDelete: (tag: TagItem) => void;
}

/**
 * 卡片式标签行（紧凑 48px 行高）：拖拽手柄、名称、说明提示、引用胶囊、星标快捷筛选、状态开关与行末菜单。
 */
export function TagRow({
  tag,
  index,
  totalCount,
  groupId,
  keyword,
  updates,
  reorderDisabled,
  reorderDisabledReason,
  isDragging,
  isDropTarget,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMove,
  onToggle,
  onEdit,
  onDelete,
}: TagRowProps): ReactElement {
  const title = tag.name ?? tag.code ?? "标签";
  const update = updates.get(tag.id);
  const blocked = update?.blocked === true;
  const enabled = update?.pending?.field === "enabled" ? update.pending.checked : tag.enabled;
  const quickFilter =
    update?.pending?.field === "quickFilter" ? update.pending.checked : tag.quickFilter;
  const hasDescription = Boolean(tag.description?.trim());
  const hasSupportNote = Boolean(tag.supportNote?.trim());

  const descriptionTooltip =
    hasDescription || hasSupportNote ? (
      <div className="grid max-w-xs gap-1.5 text-[13px] leading-relaxed">
        {hasDescription && <div>{tag.description}</div>}
        {hasSupportNote && (
          <div className="border-t border-white/15 pt-1 text-[13px] opacity-90">
            扶持说明：{tag.supportNote}
          </div>
        )}
      </div>
    ) : undefined;

  function handleReorderKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (reorderDisabled) return;
    if (event.key === "ArrowUp" && index > 0) {
      event.preventDefault();
      event.stopPropagation();
      onMove(index, "up");
    } else if (event.key === "ArrowDown" && index < totalCount - 1) {
      event.preventDefault();
      event.stopPropagation();
      onMove(index, "down");
    }
  }

  function handleRowTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.nativeEvent.isComposing || blocked || !tag.id) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onDelete(tag);
    }
  }

  const handleButton = (
    <button
      type="button"
      data-drag-handle="true"
      disabled={reorderDisabled}
      aria-label={`调整标签 ${title} 的顺序`}
      onKeyDown={handleReorderKeyDown}
      className={[
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-0 bg-transparent text-[var(--ant-color-text-tertiary)] transition-opacity",
        reorderDisabled
          ? "cursor-not-allowed opacity-0 group-hover/row:opacity-45 group-focus-within/row:opacity-45"
          : "cursor-grab opacity-0 hover:text-[var(--ant-color-text)] active:cursor-grabbing group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100",
      ].join(" ")}
    >
      <HolderOutlined className="text-[18px]" aria-hidden="true" />
    </button>
  );

  return (
    <li
      data-tag-id={tag.id}
      draggable={!reorderDisabled}
      onDragStart={(event) => onDragStart(event, index)}
      onDragOver={(event) => onDragOver(event, index)}
      onDrop={(event) => onDrop(event, index)}
      onDragEnd={onDragEnd}
      className={[
        "group/row flex min-h-12 flex-wrap items-center gap-3 px-3 py-1.5 transition-colors sm:flex-nowrap",
        "hover:bg-[var(--ant-color-fill-quaternary)] focus-within:bg-[var(--ant-color-fill-quaternary)]",
        isDropTarget ? "ring-2 ring-inset ring-[var(--ant-color-primary)]" : "",
        isDragging ? "opacity-50" : "",
      ].join(" ")}
    >
      <Tooltip title={reorderDisabledReason ?? "拖拽或聚焦后按 Alt+↑/↓ 调整顺序"}>
        <span className="inline-flex shrink-0">{handleButton}</span>
      </Tooltip>

      <button
        type="button"
        disabled={!tag.id || !groupId || blocked}
        aria-label={`编辑标签 ${title}`}
        onClick={() => onEdit(tag)}
        onKeyDown={handleRowTriggerKeyDown}
        className={[
          "flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-lg border-0 bg-transparent px-1 py-1 text-left transition-opacity focus-visible:outline-2 focus-visible:outline-[var(--ant-color-primary)] disabled:cursor-default",
          !enabled ? "opacity-65" : "",
        ].join(" ")}
      >
        <span className="min-w-0 flex-1 basis-40 truncate text-[16px] leading-6 font-medium text-[var(--ant-color-text)] sm:max-w-[240px]">
          <HighlightText text={title} keyword={keyword} />
        </span>

        <span className="hidden min-w-0 flex-1 md:block">
          {descriptionTooltip ? (
            <Tooltip title={descriptionTooltip} placement="topLeft">
              <span className="block truncate text-[14px] leading-6 text-[var(--ant-color-text-secondary)]">
                {hasDescription ? (
                  <HighlightText text={tag.description ?? ""} keyword={keyword} />
                ) : (
                  <span className="text-[var(--ant-color-text-quaternary)]">—</span>
                )}
              </span>
            </Tooltip>
          ) : (
            <span className="text-[14px] leading-6 text-[var(--ant-color-text-quaternary)]">—</span>
          )}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-2">
        <TagReferencePill tag={tag} title={title} />

        <Tooltip title={quickFilter ? "已开启快捷筛选，点击取消" : "设为快捷筛选"}>
          <Button
            type="text"
            autoInsertSpace={false}
            aria-label={`切换 ${title} 快捷筛选`}
            aria-pressed={quickFilter}
            loading={update?.pending?.field === "quickFilter"}
            disabled={!tag.id || !groupId || blocked}
            onClick={() => onToggle(tag, "quickFilter", !quickFilter)}
            className="flex! h-9! w-9! shrink-0 items-center justify-center p-0!"
            icon={
              quickFilter ? (
                <StarFilled
                  className="text-[18px] text-[var(--ant-color-primary)]"
                  aria-hidden="true"
                />
              ) : (
                <StarOutlined
                  className="text-[18px] text-[var(--ant-color-text-tertiary)]"
                  aria-hidden="true"
                />
              )
            }
          />
        </Tooltip>

        <span className="inline-flex h-9 shrink-0 items-center px-1">
          <Switch
            checked={enabled}
            loading={update?.pending?.field === "enabled"}
            disabled={!tag.id || !groupId || blocked}
            aria-label={`切换 ${title} 启用状态`}
            onChange={(checked) => onToggle(tag, "enabled", checked)}
          />
        </span>

        <TagRowMenu
          title={title}
          blocked={!tag.id || blocked}
          canEdit={Boolean(groupId)}
          canMoveUp={!reorderDisabled && index > 0}
          canMoveDown={!reorderDisabled && index < totalCount - 1}
          onMove={(direction) => onMove(index, direction)}
          onEdit={() => onEdit(tag)}
          onDelete={() => onDelete(tag)}
        />
      </div>
    </li>
  );
}
