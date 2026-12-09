import { PlusOutlined } from "@ant-design/icons";
import { App, Button, Card, Empty, Typography } from "antd";
import { type DragEvent, type ReactElement, useEffect, useRef, useState } from "react";
import { useTableSelection } from "../../../lib/batch";
import { moveOrderItem, moveOrderItemDown, moveOrderItemUp } from "../../../lib/order-list";
import { ProblemNotice } from "../../../lib/problem-notice";
import type { RowUpdates } from "../../../lib/use-row-updates";
import type { TagFlag, TagGroup, Tag as TagItem, TagToggle } from "../api/tags";
import { TagBatchActions } from "./tag-batch-actions";
import type { FilteredTagGroup } from "./tag-filter";
import { TagGroupActions } from "./tag-group-actions";
import { TagGroupHeader } from "./tag-group-header";
import { TagQuickAdd } from "./tag-quick-add";
import { TagRow } from "./tag-row";

interface TagGroupDetailProps {
  item: FilteredTagGroup;
  keyword: string;
  updates: RowUpdates<TagToggle>;
  tagReorderError: unknown;
  tagReordering: boolean;
  onReloadTagOrder: () => void;
  onReload: () => Promise<boolean>;
  onClearSearch: () => void;
  onToggleGroup: (group: TagGroup, enabled: boolean) => void;
  onToggleTag: (groupId: string, tag: TagItem, field: TagFlag, checked: boolean) => void;
  onReorderTags: (groupId: string, nextTags: TagItem[]) => void;
  onEditGroup: (group: TagGroup) => void;
  onDeleteGroup: (group: TagGroup) => void;
  onAddTag: (groupId: string) => void;
  onEditTag: (groupId: string, tag: TagItem) => void;
  onDeleteTag: (tag: TagItem) => void;
  onRefresh: () => Promise<void>;
}

export function TagGroupDetail({
  item,
  keyword,
  updates,
  tagReorderError,
  tagReordering,
  onReloadTagOrder,
  onReload,
  onClearSearch,
  onToggleGroup,
  onToggleTag,
  onReorderTags,
  onEditGroup,
  onDeleteGroup,
  onAddTag,
  onEditTag,
  onDeleteTag,
  onRefresh,
}: TagGroupDetailProps): ReactElement {
  const { message } = App.useApp();
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [batchCreateOpen, setBatchCreateOpen] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);

  const { group, groupMatched, matchedTags } = item;
  const allTags = group.tags ?? [];
  const tagCount = allTags.length;
  const filteredByTags = Boolean(keyword) && !groupMatched;
  const displayedTags = filteredByTags ? matchedTags : allTags;
  const selection = useTableSelection({
    rows: displayedTags,
    getRowKey: (tag) => tag.id ?? "",
    resetKey: `${group.id ?? ""}:${keyword}`,
  });
  const selectedKeySet = new Set(selection.selectedKeys);

  function toggleTagSelection(tagId: string, checked: boolean): void {
    if (!checked) {
      selection.setSelectedKeys(selection.selectedKeys.filter((id) => id !== tagId));
      return;
    }
    if (selectedKeySet.has(tagId)) return;
    if (selection.selectedCount >= 100) {
      message.warning("单次批量操作最多选择 100 项");
      return;
    }
    selection.setSelectedKeys([...selection.selectedKeys, tagId]);
  }
  const groupKey = group.id ? `group:${group.id}` : undefined;
  const groupUpdate = updates.get(groupKey);
  const groupTitle = group.name ?? group.code ?? "标签组";
  const reorderDisabledReason = keyword
    ? "清空搜索后可拖拽调整顺序"
    : !group.id || allTags.length < 2
      ? "组内至少需要 2 个标签才可排序"
      : undefined;
  const reorderDisabled = Boolean(reorderDisabledReason) || tagReordering;
  const firstMatchedTagId = keyword ? matchedTags[0]?.id : undefined;

  useEffect(() => {
    // 搜索命中组内标签时自动将首个命中标签滚动至可视区。
    if (!firstMatchedTagId || !listRef.current) return;
    const row = listRef.current.querySelector<HTMLElement>(`[data-tag-id="${firstMatchedTagId}"]`);
    if (typeof row?.scrollIntoView === "function") {
      row.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [firstMatchedTagId]);

  function handleDragStart(event: DragEvent<HTMLLIElement>, index: number): void {
    if (reorderDisabled) return;
    const target = displayedTags[index];
    if (!target?.id) return;
    setDraggingIndex(index);
    setOverIndex(index);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", target.id);
  }

  function handleDragOver(event: DragEvent<HTMLLIElement>, index: number): void {
    if (reorderDisabled || draggingIndex === null) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overIndex !== index) setOverIndex(index);
  }

  function handleDrop(event: DragEvent<HTMLLIElement>, index: number): void {
    if (reorderDisabled || draggingIndex === null || !group.id) return;
    event.preventDefault();
    if (draggingIndex !== index) {
      onReorderTags(group.id, moveOrderItem(allTags, draggingIndex, index));
    }
    setDraggingIndex(null);
    setOverIndex(null);
  }

  function handleDragEnd(): void {
    setDraggingIndex(null);
    setOverIndex(null);
  }

  function moveTag(index: number, direction: "up" | "down"): void {
    if (reorderDisabled || !group.id) return;
    const next =
      direction === "up" ? moveOrderItemUp(allTags, index) : moveOrderItemDown(allTags, index);
    onReorderTags(group.id, next);
  }

  function renderUpdateError(
    key: string | undefined,
    label: string | undefined,
  ): ReactElement | null {
    const error = updates.get(key)?.error;
    if (!error) return null;
    return (
      <div key={key} className="grid gap-1">
        <Typography.Text strong>{label}</Typography.Text>
        <ProblemNotice error={error} onRetry={() => void updates.reload(key, onReload)} />
      </div>
    );
  }

  const hasErrors =
    Boolean(updates.get(groupKey)?.error) ||
    allTags.some((t) => Boolean(updates.get(t.id)?.error)) ||
    Boolean(tagReorderError);

  const displayGroup = groupUpdate?.pending
    ? { ...group, enabled: groupUpdate.pending.checked }
    : group;

  return (
    <section className="min-w-0 flex-1">
      <Card
        size="small"
        title={
          <TagGroupHeader
            group={displayGroup}
            keyword={keyword}
            toggleLoading={groupUpdate?.pending?.field === "enabled"}
            blocked={groupUpdate?.blocked === true}
            onToggleGroup={onToggleGroup}
          />
        }
        extra={
          <TagGroupActions
            group={displayGroup}
            blocked={groupUpdate?.blocked === true}
            onAddTag={onAddTag}
            onBatchAddTags={() => setBatchCreateOpen(true)}
            onEditGroup={onEditGroup}
            onDeleteGroup={onDeleteGroup}
          />
        }
        styles={{ body: { padding: 0 } }}
      >
        {hasErrors && (
          <div className="grid gap-2 border-b border-[var(--ant-color-border-secondary)] px-3 py-2.5">
            {renderUpdateError(groupKey, groupTitle)}
            {allTags.map((tag) => renderUpdateError(tag.id, tag.name ?? tag.code))}
            {Boolean(tagReorderError) && (
              <ProblemNotice error={tagReorderError} onRetry={onReloadTagOrder} />
            )}
          </div>
        )}

        {keyword && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] px-3 py-1.5 text-xs text-[var(--ant-color-text-secondary)]">
            <span>
              {filteredByTags
                ? `当前搜索「${keyword}」：显示 ${displayedTags.length} / ${tagCount} 个匹配标签`
                : `当前搜索「${keyword}」命中分组本身，展示全部 ${tagCount} 个标签`}
            </span>
            <Button
              className="touch-target"
              type="link"
              size="small"
              autoInsertSpace={false}
              onClick={onClearSearch}
            >
              清空搜索
            </Button>
          </div>
        )}

        <TagBatchActions
          key={selection.resetKey}
          groupId={group.id}
          groupName={groupTitle}
          displayedTags={displayedTags}
          selection={selection}
          batchCreateOpen={batchCreateOpen}
          onCloseBatchCreate={() => setBatchCreateOpen(false)}
          onRefresh={onRefresh}
        />

        {tagCount === 0 ? (
          <div className="px-4 py-10">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="该标签组下还没有标签，添加一个开始使用"
            >
              {group.id && (
                <Button
                  type="primary"
                  size="small"
                  className="touch-target"
                  autoInsertSpace={false}
                  icon={<PlusOutlined aria-hidden="true" />}
                  onClick={() => {
                    if (group.id) onAddTag(group.id);
                  }}
                >
                  添加第一个标签
                </Button>
              )}
            </Empty>
          </div>
        ) : (
          <ol
            ref={listRef}
            aria-label={`${groupTitle}标签列表`}
            className="m-0 list-none divide-y divide-[var(--ant-color-border-secondary)] p-0"
          >
            {displayedTags.map((tag, index) => (
              <TagRow
                key={tag.id ?? tag.code}
                tag={tag}
                index={index}
                totalCount={displayedTags.length}
                groupId={group.id}
                keyword={keyword}
                updates={updates}
                reorderDisabled={reorderDisabled}
                reorderDisabledReason={reorderDisabledReason}
                isDragging={draggingIndex === index}
                isDropTarget={
                  overIndex === index && draggingIndex !== null && draggingIndex !== index
                }
                selected={Boolean(tag.id && selectedKeySet.has(tag.id))}
                onSelectChange={toggleTagSelection}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onDragEnd={handleDragEnd}
                onMove={moveTag}
                onToggle={(target, field, checked) => {
                  if (group.id) onToggleTag(group.id, target, field, checked);
                }}
                onEdit={(target) => {
                  if (group.id) onEditTag(group.id, target);
                }}
                onDelete={onDeleteTag}
              />
            ))}
          </ol>
        )}

        {group.id && !keyword && <TagQuickAdd groupId={group.id} onCreated={onRefresh} />}
      </Card>
    </section>
  );
}
