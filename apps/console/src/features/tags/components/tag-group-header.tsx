import { DeleteOutlined, EditOutlined, MoreOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Dropdown, type MenuProps, Switch, Typography } from "antd";
import type { ReactElement } from "react";
import type { TagGroup } from "../api/tags";
import { HighlightText } from "./highlight-text";

interface TagGroupHeaderProps {
  group: TagGroup;
  keyword: string;
  toggleLoading: boolean;
  blocked: boolean;
  onToggleGroup: (group: TagGroup, enabled: boolean) => void;
  onAddTag: (groupId: string) => void;
  onEditGroup: (group: TagGroup) => void;
  onDeleteGroup: (group: TagGroup) => void;
}

/**
 * 右侧详情单行精简头部：展示组名、状态开关、新增标签主按钮与更多操作菜单。
 */
export function TagGroupHeader({
  group,
  keyword,
  toggleLoading,
  blocked,
  onToggleGroup,
  onAddTag,
  onEditGroup,
  onDeleteGroup,
}: TagGroupHeaderProps): ReactElement {
  const groupTitle = group.name ?? group.code ?? "标签组";

  const groupMenuItems: MenuProps["items"] = [
    {
      key: "edit-group",
      label: "编辑标签组",
      icon: <EditOutlined aria-hidden="true" />,
      disabled: !group.id || blocked,
      onClick: () => onEditGroup(group),
    },
    { type: "divider" },
    {
      key: "delete-group",
      label: "删除标签组",
      icon: <DeleteOutlined aria-hidden="true" />,
      danger: true,
      disabled: !group.id || blocked,
      onClick: () => onDeleteGroup(group),
    },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ant-color-border-secondary)] px-5 py-4">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <Typography.Title
          level={3}
          className="m-0! truncate text-[22px]! leading-snug! font-semibold!"
        >
          <HighlightText text={groupTitle} keyword={keyword} />
        </Typography.Title>
        <span className="inline-flex shrink-0 items-center gap-2">
          <Switch
            checked={group.enabled}
            loading={toggleLoading}
            disabled={!group.id || blocked}
            aria-label={`切换标签组 ${groupTitle} 启用状态`}
            onChange={(enabled) => onToggleGroup(group, enabled)}
          />
          <span className="text-[14px] text-[var(--ant-color-text-secondary)]">
            {group.enabled ? "启用中" : "已停用"}
          </span>
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="primary"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          disabled={!group.id}
          onClick={() => {
            if (group.id) onAddTag(group.id);
          }}
        >
          新增标签
        </Button>
        <Dropdown menu={{ items: groupMenuItems }} trigger={["click"]} placement="bottomRight">
          <Button
            type="text"
            autoInsertSpace={false}
            aria-label="更多分组操作"
            disabled={!group.id}
            icon={<MoreOutlined className="text-[18px]" aria-hidden="true" />}
            className="flex! h-9! w-9! items-center justify-center p-0!"
          />
        </Dropdown>
      </div>
    </div>
  );
}
