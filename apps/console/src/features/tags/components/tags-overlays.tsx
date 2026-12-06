import { App } from "antd";
import type { ReactElement } from "react";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { deleteTag, deleteTagGroup, type TagGroup, type Tag as TagItem } from "../api/tags";
import { type BlockedDeletion, DeleteBlockedModal } from "./delete-blocked-modal";
import { GroupEditor } from "./group-editor";
import { TagEditor } from "./tag-editor";
import type { FilteredTagGroup } from "./tag-filter";

export type TagEditorTarget =
  | { kind: "group"; value?: TagGroup }
  | { kind: "tag"; groupId: string; value?: TagItem };

export type TagDeletionTarget =
  | { kind: "group"; value: TagGroup }
  | { kind: "tag"; value: TagItem };

interface TagsOverlaysProps {
  allGroups: TagGroup[];
  visibleGroups: readonly FilteredTagGroup[];
  activeGroupId: string | undefined;
  edit: TagEditorTarget | undefined;
  deletion: TagDeletionTarget | undefined;
  blockedDeletion: BlockedDeletion | undefined;
  disablingBlocked: boolean;
  onCloseEdit: () => void;
  onFinishEdit: () => Promise<void>;
  onDismissDeletion: () => void;
  onSelectAfterGroupDelete: (nextGroupId: string | undefined) => Promise<void>;
  onDisableBlocked: (target: BlockedDeletion) => Promise<void>;
  onCloseBlocked: () => void;
  onRefresh: () => Promise<void>;
}

/**
 * 集中挂载标签字典页的浮层交互：删除拦截引导弹窗、审计删除弹窗、标签组编辑弹窗与标签编辑弹窗。
 */
export function TagsOverlays({
  allGroups,
  visibleGroups,
  activeGroupId,
  edit,
  deletion,
  blockedDeletion,
  disablingBlocked,
  onCloseEdit,
  onFinishEdit,
  onDismissDeletion,
  onSelectAfterGroupDelete,
  onDisableBlocked,
  onCloseBlocked,
  onRefresh,
}: TagsOverlaysProps): ReactElement {
  const { message } = App.useApp();

  return (
    <>
      {blockedDeletion && (
        <DeleteBlockedModal
          target={blockedDeletion}
          busy={disablingBlocked}
          onDisableInstead={onDisableBlocked}
          onClose={onCloseBlocked}
        />
      )}

      {deletion && (
        <ReasonDialog
          title={deletion.kind === "group" ? "删除标签组" : "删除标签"}
          description={
            deletion.kind === "group"
              ? `即将永久删除标签组「${deletion.value.name ?? deletion.value.code}」（${deletion.value.code}），删除后不可恢复。`
              : `即将永久删除标签「${deletion.value.name ?? deletion.value.code}」（${deletion.value.code}），删除后不可恢复。`
          }
          onConfirm={async (reason) => {
            if (deletion.kind === "group") {
              const deletedIndex = visibleGroups.findIndex(
                ({ group }) => group.id === deletion.value.id,
              );
              const nextGroup = visibleGroups[deletedIndex + 1] ?? visibleGroups[deletedIndex - 1];
              await deleteTagGroup(deletion.value, reason);
              message.success("已删除标签组");
              if (activeGroupId === deletion.value.id) {
                await onSelectAfterGroupDelete(nextGroup?.group.id);
              }
            } else {
              await deleteTag(deletion.value, reason);
              message.success("已删除标签");
            }
            await onRefresh();
          }}
          onDismiss={onDismissDeletion}
          onRefresh={() => void onRefresh()}
        />
      )}

      {edit?.kind === "group" && (
        <GroupEditor group={edit.value} onClose={onCloseEdit} onRefresh={onFinishEdit} />
      )}

      {edit?.kind === "tag" && (
        <TagEditor
          groups={allGroups}
          groupId={edit.groupId}
          tag={edit.value}
          onClose={onCloseEdit}
          onRefresh={onFinishEdit}
        />
      )}
    </>
  );
}
