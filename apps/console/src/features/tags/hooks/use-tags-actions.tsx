import { useQueryClient } from "@tanstack/react-query";
import { App, Button } from "antd";
import type { RowUpdates } from "../../../lib/use-row-updates";
import {
  patchGroupInList,
  patchTagInList,
  type TagFlag,
  type TagGroup,
  type Tag as TagItem,
  type TagToggle,
  tagGroupOptions,
  toggleGroupEnabled,
  updateTagToggle,
} from "../api/tags";
import { type TagOrdering, useTagOrdering } from "./use-tag-ordering";

export interface TagsActions extends TagOrdering {
  toggleGroup: (group: TagGroup, enabled: boolean) => Promise<void>;
  toggleTag: (groupId: string, tag: TagItem, field: TagFlag, checked: boolean) => Promise<void>;
}

/** 开关在请求期间按行显示目标值，只有服务端确认的版本可用于后续编辑和撤销。 */
export function useTagsActions(groups: TagGroup[], updates: RowUpdates<TagToggle>): TagsActions {
  const cache = useQueryClient();
  const { message } = App.useApp();
  const ordering = useTagOrdering(groups, showUndoToast);

  const queryKey = tagGroupOptions().queryKey;
  const undoToastKey = "tags-undo-action";

  async function applyReceipt(update: (current: TagGroup[]) => TagGroup[]): Promise<void> {
    cache.setQueryData(queryKey, (current) => current && update(current));
    // 在写回前已发出的 GET 可能晚到。重新发起这次读取，避免旧字典覆盖确认的版本。
    if (cache.isFetching({ queryKey })) await cache.invalidateQueries({ queryKey });
  }

  function showUndoToast(label: string, onUndo: () => Promise<void>): void {
    let clicked = false;
    void message.open({
      key: undoToastKey,
      type: "success",
      duration: 5,
      content: (
        <span className="inline-flex items-center gap-2">
          <span>{label}</span>
          <Button
            type="link"
            size="small"
            autoInsertSpace={false}
            className="h-auto! p-0! text-[14px]!"
            onClick={() => {
              if (clicked) return;
              clicked = true;
              message.destroy(undoToastKey);
              void onUndo();
            }}
          >
            撤销
          </Button>
        </span>
      ),
    });
  }

  async function toggleGroup(group: TagGroup, enabled: boolean, allowUndo = true): Promise<void> {
    if (!group.id) return;
    const groupId = group.id;
    const groupKey = `group:${groupId}`;

    await updates.submit(groupKey, { field: "enabled", checked: enabled }, async () => {
      const { version } = await toggleGroupEnabled(group, enabled);
      await applyReceipt((current) =>
        patchGroupInList(current, groupId, (item) =>
          item.version > version ? item : { ...item, enabled, version },
        ),
      );
      if (allowUndo) {
        showUndoToast(enabled ? "已启用标签组" : "已停用标签组", async () => {
          await toggleGroup({ ...group, enabled, version }, !enabled, false);
        });
      } else {
        message.success("已撤销更改");
      }
    });
  }

  async function toggleTag(
    groupId: string,
    tag: TagItem,
    field: TagFlag,
    checked: boolean,
    allowUndo = true,
  ): Promise<void> {
    if (!tag.id) return;
    const tagId = tag.id;

    await updates.submit(tagId, { field, checked }, async () => {
      const { version } = await updateTagToggle(groupId, tag, field, checked);
      await applyReceipt((current) =>
        patchTagInList(current, groupId, tagId, (item) =>
          item.version > version ? item : { ...item, [field]: checked, version },
        ),
      );
      if (allowUndo) {
        const label =
          field === "enabled"
            ? checked
              ? "已启用标签"
              : "已停用标签"
            : checked
              ? "已设为快捷筛选"
              : "已取消快捷筛选";
        showUndoToast(label, async () => {
          await toggleTag(groupId, { ...tag, [field]: checked, version }, field, !checked, false);
        });
      } else {
        message.success("已撤销更改");
      }
    });
  }

  return {
    ...ordering,
    toggleGroup: (group, enabled) => toggleGroup(group, enabled, true),
    toggleTag: (groupId, tag, field, checked) => toggleTag(groupId, tag, field, checked, true),
  };
}
