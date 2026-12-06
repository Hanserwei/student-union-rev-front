import { MoreOutlined } from "@ant-design/icons";
import { Button, Dropdown, type MenuProps, Tooltip } from "antd";
import { type ReactElement, type ReactNode, useRef } from "react";

export interface RowActionItem {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** 禁用时在悬停提示中解释原因，避免用户困惑按钮为何不可点。 */
  disabledReason?: string;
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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [first] = items;
  if (!first) return null;
  if (items.length === 1) {
    const isDisabled = Boolean(disabled || first.disabled);
    const button = (
      <Button
        size="small"
        autoInsertSpace={false}
        danger={Boolean(first.destructive)}
        disabled={isDisabled}
        onClick={first.onClick}
      >
        {first.label}
      </Button>
    );
    if (isDisabled && first.disabledReason) {
      return (
        <Tooltip title={first.disabledReason}>
          <span className="inline-block">{button}</span>
        </Tooltip>
      );
    }
    return button;
  }
  const menuItems: NonNullable<MenuProps["items"]> = items.flatMap((item, index) => [
    ...(item.separatorBefore ? [{ type: "divider" as const, key: `divider-${index}` }] : []),
    {
      key: `${index}-${item.label}`,
      label:
        item.disabled && item.disabledReason ? (
          <Tooltip title={item.disabledReason} placement="left">
            <span className="inline-block w-full">{item.label}</span>
          </Tooltip>
        ) : (
          item.label
        ),
      ...(item.icon !== undefined ? { icon: item.icon } : {}),
      ...(item.destructive !== undefined ? { danger: item.destructive } : {}),
      ...(item.disabled !== undefined ? { disabled: item.disabled } : {}),
      onClick: () => {
        // 下拉菜单项关闭后会销毁，先将焦点交回常驻触发按钮，使由此打开的弹窗能记录并还原正确的键盘焦点。
        triggerRef.current?.focus();
        item.onClick();
      },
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
        ref={triggerRef}
        type="text"
        size="small"
        icon={<MoreOutlined aria-hidden="true" />}
        disabled={Boolean(disabled)}
        aria-label={`${label}的更多操作`}
      />
    </Dropdown>
  );
}
