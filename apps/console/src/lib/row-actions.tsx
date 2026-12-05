import { MoreOutlined } from "@ant-design/icons";
import { Button, Dropdown, type MenuProps } from "antd";
import type { ReactElement, ReactNode } from "react";

export interface RowActionItem {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
  separatorBefore?: boolean;
  icon?: ReactNode;
}

interface RowActionsProps {
  label: string;
  disabled?: boolean;
  items: readonly RowActionItem[];
}

export function RowActions({ label, disabled, items }: RowActionsProps): ReactElement | null {
  const [first] = items;
  if (!first) return null;
  if (items.length === 1) {
    return (
      <Button
        size="small"
        danger={Boolean(first.destructive)}
        disabled={Boolean(disabled || first.disabled)}
        onClick={first.onClick}
      >
        {first.label}
      </Button>
    );
  }
  const menuItems: NonNullable<MenuProps["items"]> = items.flatMap((item, index) => [
    ...(item.separatorBefore ? [{ type: "divider" as const, key: `divider-${index}` }] : []),
    {
      key: `${index}-${item.label}`,
      label: item.label,
      ...(item.icon !== undefined ? { icon: item.icon } : {}),
      ...(item.destructive !== undefined ? { danger: item.destructive } : {}),
      ...(item.disabled !== undefined ? { disabled: item.disabled } : {}),
      onClick: () => item.onClick(),
    },
  ]);
  return (
    <Dropdown
      trigger={["click"]}
      disabled={Boolean(disabled)}
      placement="bottomRight"
      destroyOnHidden
      menu={{ items: menuItems }}
    >
      <Button
        type="text"
        size="small"
        icon={<MoreOutlined aria-hidden="true" />}
        disabled={Boolean(disabled)}
        aria-label={`${label}的更多操作`}
      />
    </Dropdown>
  );
}
