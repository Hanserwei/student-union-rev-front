import { DeleteOutlined, EditOutlined, MoreOutlined } from "@ant-design/icons";
import { Button, Dropdown, type MenuProps } from "antd";
import type { ReactElement } from "react";

interface Props {
  title: string;
  blocked: boolean;
  canEdit: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (direction: "up" | "down") => void;
}

export function TagRowMenu({
  title,
  blocked,
  canEdit,
  canMoveUp,
  canMoveDown,
  onEdit,
  onDelete,
  onMove,
}: Props): ReactElement {
  const menuItems: MenuProps["items"] = [
    {
      key: "edit",
      label: "编辑",
      icon: <EditOutlined aria-hidden="true" />,
      disabled: blocked || !canEdit,
      onClick: onEdit,
    },
    {
      key: "move-up",
      label: "上移标签",
      disabled: blocked || !canMoveUp,
      onClick: () => onMove("up"),
    },
    {
      key: "move-down",
      label: "下移标签",
      disabled: blocked || !canMoveDown,
      onClick: () => onMove("down"),
    },
    { type: "divider" },
    {
      key: "delete",
      label: "删除",
      icon: <DeleteOutlined aria-hidden="true" />,
      danger: true,
      disabled: blocked,
      onClick: onDelete,
    },
  ];

  return (
    <Dropdown menu={{ items: menuItems }} trigger={["click"]} placement="bottomRight">
      <Button
        type="text"
        autoInsertSpace={false}
        aria-label={`${title}的更多操作`}
        disabled={blocked}
        icon={<MoreOutlined className="text-[18px]" aria-hidden="true" />}
        className="flex! h-9! w-9! shrink-0 items-center justify-center p-0! opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
      />
    </Dropdown>
  );
}
