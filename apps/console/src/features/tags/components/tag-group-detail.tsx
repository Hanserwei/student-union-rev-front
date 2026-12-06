import { PlusOutlined } from "@ant-design/icons";
import { App, Button, Card, Space, Switch, Tag, Tooltip, Typography } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import type { RowUpdates } from "../../../lib/use-row-updates";
import { type TagFlag, type TagGroup, type Tag as TagItem, toggleGroupEnabled } from "../api/tags";

import type { FilteredTagGroup } from "./tag-filter";
import { TagTable } from "./tag-table";

interface TagGroupDetailProps {
  item: FilteredTagGroup;
  keyword: string;
  updates: RowUpdates<TagFlag>;
  onReload: () => Promise<boolean>;
  onClearSearch: () => void;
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
  onReload,
  onClearSearch,
  onEditGroup,
  onDeleteGroup,
  onAddTag,
  onEditTag,
  onDeleteTag,
  onRefresh,
}: TagGroupDetailProps): ReactElement {
  const { message } = App.useApp();
  const { group, groupMatched, matchedTags } = item;
  const allTags = group.tags ?? [];
  const tagCount = allTags.length;
  const hasTags = tagCount > 0;
  const filteredByTags = Boolean(keyword) && !groupMatched;
  const displayedTags = filteredByTags ? matchedTags : allTags;
  const groupKey = group.id ? `group:${group.id}` : undefined;
  const groupUpdate = updates.get(groupKey);

  function handleToggleGroup(enabled: boolean): void {
    void updates.submit(groupKey, "enabled", async () => {
      await toggleGroupEnabled(group, enabled);
      message.success(enabled ? "已启用标签组" : "已停用标签组");
      await onRefresh();
    });
  }

  function updateError(key: string | undefined, label: string | undefined): ReactElement | null {
    const error = updates.get(key)?.error;
    if (!error) return null;
    return (
      <div key={key} className="grid gap-1">
        <Typography.Text strong>{label}</Typography.Text>
        <ProblemNotice error={error} onRetry={() => void updates.reload(key, onReload)} />
      </div>
    );
  }

  const deleteGroupButton = (
    <Button
      size="small"
      danger
      autoInsertSpace={false}
      disabled={!group.id || hasTags || groupUpdate?.blocked === true}
      onClick={() => onDeleteGroup(group)}
    >
      删除标签组
    </Button>
  );

  return (
    <Card size="small">
      <div className="grid min-w-0 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ant-color-border-secondary)] pb-3">
          <Space wrap size="small">
            <Typography.Title level={4} className="m-0!">
              {group.name ?? group.code}
            </Typography.Title>
            <Typography.Text type="secondary" className="font-mono text-xs">
              {group.code}
            </Typography.Text>
            <Tag variant="filled" className="m-0!">
              {group.multiSelect ? "多选" : "单选"}
            </Tag>
            <Typography.Text type="secondary" className="text-xs tabular-nums">
              排序 {group.sortOrder}
            </Typography.Text>
          </Space>
          <Space wrap size="small">
            <Switch
              size="small"
              checked={group.enabled}
              loading={groupUpdate?.pending === "enabled"}
              disabled={!group.id || groupUpdate?.blocked === true}
              checkedChildren="启用"
              unCheckedChildren="停用"
              aria-label={`切换标签组 ${group.name ?? group.code ?? ""} 启用状态`}
              onChange={handleToggleGroup}
            />
            <Button
              size="small"
              autoInsertSpace={false}
              disabled={!group.id || groupUpdate?.blocked === true}
              onClick={() => onEditGroup(group)}
            >
              编辑标签组
            </Button>
            {hasTags ? (
              <Tooltip title={`该组下仍有 ${tagCount} 个标签，请先删除组内标签`}>
                <span className="inline-block">{deleteGroupButton}</span>
              </Tooltip>
            ) : (
              deleteGroupButton
            )}
            <Button
              type="primary"
              size="small"
              autoInsertSpace={false}
              icon={<PlusOutlined aria-hidden="true" />}
              disabled={!group.id}
              onClick={() => {
                if (group.id) onAddTag(group.id);
              }}
            >
              新增标签
            </Button>
          </Space>
        </div>

        {updateError(groupKey, group.name ?? group.code)}
        {allTags.map((tag) => updateError(tag.id, tag.name ?? tag.code))}
        {keyword && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--ant-color-fill-quaternary)] px-3 py-1.5 text-xs text-[var(--ant-color-text-secondary)]">
            <span>
              {filteredByTags
                ? `当前搜索「${keyword}」：显示 ${displayedTags.length} / ${tagCount} 个匹配标签`
                : `当前搜索「${keyword}」命中分组本身，展示全部 ${tagCount} 个标签`}
            </span>
            <Button type="link" size="small" autoInsertSpace={false} onClick={onClearSearch}>
              清空搜索
            </Button>
          </div>
        )}

        <TagTable
          rows={displayedTags}
          groupId={group.id}
          updates={updates}
          onRefresh={onRefresh}
          onEditTag={onEditTag}
          onDeleteTag={onDeleteTag}
        />
      </div>
    </Card>
  );
}
