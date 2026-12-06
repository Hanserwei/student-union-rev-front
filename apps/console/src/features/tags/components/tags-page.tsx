import { PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Empty, type InputRef } from "antd";
import { type ReactElement, useRef, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { useRowUpdates } from "../../../lib/use-row-updates";
import { type TagGroup, type Tag as TagItem, type TagToggle, tagGroupOptions } from "../api/tags";
import { groupOrderKey } from "../hooks/use-tag-ordering";
import { useTagSelection } from "../hooks/use-tag-selection";
import { useTagsActions } from "../hooks/use-tags-actions";
import { useCompactLayout, useTagsKeyboard } from "../hooks/use-tags-keyboard";
import type { BlockedDeletion } from "./delete-blocked-modal";
import { TagGroupDetail } from "./tag-group-detail";
import { TagGroupList } from "./tag-group-list";
import { TagGroupMobileSelect } from "./tag-group-mobile-select";
import { totalTagReferences } from "./tag-helpers";
import { TagsHeader } from "./tags-header";
import { type TagDeletionTarget, type TagEditorTarget, TagsOverlays } from "./tags-overlays";
import { TagsSkeleton } from "./tags-skeleton";

export function TagsPage(): ReactElement {
  const groups = useQuery(tagGroupOptions());
  const cache = useQueryClient();
  const compact = useCompactLayout();
  const searchInputRef = useRef<InputRef>(null);

  const updates = useRowUpdates<TagToggle>();
  const actions = useTagsActions(groups.data ?? [], updates);

  const [edit, setEdit] = useState<TagEditorTarget>();
  const [deletion, setDeletion] = useState<TagDeletionTarget>();
  const [blockedDeletion, setBlockedDeletion] = useState<BlockedDeletion>();
  const [disablingBlocked, setDisablingBlocked] = useState(false);

  const allGroups = actions.groups;
  const { keyword, visibleGroups, activeItem, selectGroup, changeKeyword, selectAfterDeletion } =
    useTagSelection(
      allGroups,
      groups.isSuccess && groups.isFetchedAfterMount && groups.fetchStatus === "idle",
    );
  const trimmedKeyword = keyword.trim();
  const groupOrder = actions.orders.get(groupOrderKey);
  const tagOrder = actions.orders.get(activeItem?.group.id);
  const reloadGroups = async (): Promise<boolean> => (await groups.refetch()).isSuccess;

  const groupReorderDisabledReason = trimmedKeyword
    ? "清空搜索后可拖拽调整顺序"
    : allGroups.length < 2
      ? "至少需要 2 个标签组才可排序"
      : undefined;

  useTagsKeyboard({
    hasOverlay: Boolean(edit || deletion || blockedDeletion),
    visibleGroups,
    activeGroupId: activeItem?.group.id,
    searchInputRef,
    onSelectGroup: selectGroup,
  });

  async function refresh(): Promise<void> {
    await cache.invalidateQueries({ queryKey: tagGroupOptions().queryKey });
  }

  async function finishEditing(): Promise<void> {
    await refresh();
    setEdit((current) => (current === edit ? undefined : current));
  }

  function requestDeleteGroup(group: TagGroup): void {
    if ((group.tags ?? []).length > 0) {
      setBlockedDeletion({ kind: "group", value: group });
      return;
    }
    setDeletion({ kind: "group", value: group });
  }

  function requestDeleteTag(tag: TagItem): void {
    if (totalTagReferences(tag) > 0) {
      setBlockedDeletion({ kind: "tag", value: tag });
      return;
    }
    setDeletion({ kind: "tag", value: tag });
  }

  async function disableBlockedTarget(target: BlockedDeletion): Promise<void> {
    setDisablingBlocked(true);
    try {
      const targetGroupId =
        target.kind === "tag" ? (target.value.groupId ?? activeItem?.group.id) : undefined;
      if (target.kind === "group") await actions.toggleGroup(target.value, false);
      else if (targetGroupId)
        await actions.toggleTag(targetGroupId, target.value, "enabled", false);
      // 请求结果及冲突刷新入口位于对应行，关闭说明弹窗后才能操作。
      setBlockedDeletion(undefined);
    } finally {
      setDisablingBlocked(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-4">
      <TagsHeader
        keyword={keyword}
        searchInputRef={searchInputRef}
        onChangeKeyword={(value) => void changeKeyword(value)}
      />

      {Boolean(groupOrder?.error) && (
        <ProblemNotice
          error={groupOrder?.error}
          onRetry={() => void actions.orders.reload(groupOrderKey, reloadGroups)}
        />
      )}

      {groups.isPending ? (
        <TagsSkeleton narrow={compact} />
      ) : groups.error ? (
        <ProblemNotice error={groups.error} onRetry={() => void groups.refetch()} />
      ) : allGroups.length === 0 ? (
        <Card className="rounded-xl!">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span className="text-[15px] text-[var(--ant-color-text-secondary)]">
                尚无标签组，先创建一个分组用于组织档案与专区筛选字典
              </span>
            }
          >
            <Button
              type="primary"
              autoInsertSpace={false}
              icon={<PlusOutlined aria-hidden="true" />}
              onClick={() => setEdit({ kind: "group" })}
            >
              新建标签组
            </Button>
          </Empty>
        </Card>
      ) : !activeItem ? (
        <Card className="rounded-xl!">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span className="text-[15px] text-[var(--ant-color-text-secondary)]">
                没有匹配的标签组或标签
              </span>
            }
          >
            <Button autoInsertSpace={false} onClick={() => void changeKeyword("")}>
              清空搜索
            </Button>
          </Empty>
        </Card>
      ) : (
        <div className={compact ? "grid gap-4" : "flex items-start gap-4"}>
          {compact ? (
            <TagGroupMobileSelect
              items={visibleGroups}
              activeGroupId={activeItem.group.id}
              onSelect={selectGroup}
              reorderDisabled={Boolean(groupReorderDisabledReason || groupOrder?.blocked)}
              onReorder={(nextGroups) => void actions.reorderGroups(nextGroups)}
              onCreateGroup={() => setEdit({ kind: "group" })}
            />
          ) : (
            <TagGroupList
              items={visibleGroups}
              totalCount={allGroups.length}
              activeGroupId={activeItem.group.id}
              keyword={trimmedKeyword}
              reorderDisabledReason={groupReorderDisabledReason}
              reordering={Boolean(groupOrder?.blocked)}
              onSelect={selectGroup}
              onReorder={(nextGroups) => void actions.reorderGroups(nextGroups)}
              onCreateGroup={() => setEdit({ kind: "group" })}
            />
          )}

          <TagGroupDetail
            key={activeItem.group.id ?? activeItem.group.code}
            item={activeItem}
            keyword={trimmedKeyword}
            updates={updates}
            tagReorderError={tagOrder?.error}
            tagReordering={Boolean(tagOrder?.blocked)}
            onReloadTagOrder={() => void actions.orders.reload(activeItem.group.id, reloadGroups)}
            onReload={reloadGroups}
            onClearSearch={() => void changeKeyword("")}
            onToggleGroup={(group, enabled) => void actions.toggleGroup(group, enabled)}
            onToggleTag={(targetGroupId, tag, field, checked) =>
              void actions.toggleTag(targetGroupId, tag, field, checked)
            }
            onReorderTags={(targetGroupId, nextTags) =>
              void actions.reorderGroupTags(targetGroupId, nextTags)
            }
            onEditGroup={(group) => setEdit({ kind: "group", value: group })}
            onDeleteGroup={requestDeleteGroup}
            onAddTag={(targetGroupId) => setEdit({ kind: "tag", groupId: targetGroupId })}
            onEditTag={(targetGroupId, tag) =>
              setEdit({ kind: "tag", groupId: targetGroupId, value: tag })
            }
            onDeleteTag={requestDeleteTag}
            onRefresh={refresh}
          />
        </div>
      )}

      <TagsOverlays
        allGroups={allGroups}
        visibleGroups={visibleGroups}
        activeGroupId={activeItem?.group.id}
        edit={edit}
        deletion={deletion}
        blockedDeletion={blockedDeletion}
        disablingBlocked={disablingBlocked}
        onCloseEdit={() => setEdit(undefined)}
        onFinishEdit={finishEditing}
        onDismissDeletion={() => setDeletion(undefined)}
        onSelectAfterGroupDelete={selectAfterDeletion}
        onDisableBlocked={disableBlockedTarget}
        onCloseBlocked={() => setBlockedDeletion(undefined)}
        onRefresh={refresh}
      />
    </div>
  );
}
