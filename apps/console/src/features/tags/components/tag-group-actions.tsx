import { DeleteOutlined, EditOutlined, MoreOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Dropdown, type MenuProps, Space } from "antd";
import type { ReactElement } from "react";
import type { TagGroup } from "../api/tags";

interface TagGroupActionsProps {
  group: TagGroup;
  blocked: boolean;
  onAddTag: (groupId: string) => void;
  onBatchAddTags: () => void;
  onEditGroup: (group: TagGroup) => void;
  onDeleteGroup: (group: TagGroup) => void;
}

export function TagGroupActions({
  group,
  blocked,
  onAddTag,
  onBatchAddTags,
  onEditGroup,
  onDeleteGroup,
}: TagGroupActionsProps): ReactElement {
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
    <Space size="small">
      <Button
        size="small"
        className="touch-target"
        autoInsertSpace={false}
        disabled={!group.id}
        onClick={onBatchAddTags}
      >
        批量新增
      </Button>
      <Button
        type="primary"
        size="small"
        className="touch-target"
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
          size="small"
          className="touch-target"
          autoInsertSpace={false}
          aria-label="更多分组操作"
          disabled={!group.id}
          icon={<MoreOutlined aria-hidden="true" />}
        />
      </Dropdown>
    </Space>
  );
}
