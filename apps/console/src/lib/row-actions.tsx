import { DownOutlined, LoadingOutlined } from "@ant-design/icons";
import { Button, Dropdown, type MenuProps, Space, Tooltip } from "antd";
import { type ReactElement, type ReactNode, useId, useRef } from "react";

export interface RowActionItem {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** 禁用时在悬停提示中解释原因，避免用户困惑按钮为何不可点。 */
  disabledReason?: string;
  destructive?: boolean;
  separatorBefore?: boolean;
  icon?: ReactNode;
  /** 异步切换进行中时展示按钮加载态，防止双击重复提交。 */
  loading?: boolean;
}

export interface RowActionsProps {
  label: string;
  disabled?: boolean;
  /** 表格行内直接平铺展示的最大操作数（默认 4）；超出时保留前 maxInline - 1 项，其余收入末尾「更多」菜单。 */
  maxInline?: number;
  items: readonly RowActionItem[];
}

export function RowActions({
  label,
  disabled,
  maxInline = 4,
  items,
}: RowActionsProps): ReactElement | null {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const groupId = useId();
  if (items.length === 0) return null;

  const limit = Math.max(1, maxInline);
  const hasOverflow = items.length > limit;
  const inlineCount = hasOverflow ? Math.max(0, limit - 1) : items.length;
  const inlineItems = items.slice(0, inlineCount);
  const overflowItems = hasOverflow ? items.slice(inlineCount) : [];

  const menuItems: NonNullable<MenuProps["items"]> = overflowItems.flatMap((item, index) => [
    ...(index > 0 && item.separatorBefore
      ? [{ type: "divider" as const, key: `divider-${index}` }]
      : []),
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
      icon: item.loading ? <LoadingOutlined spin aria-hidden="true" /> : item.icon,
      ...(item.destructive !== undefined ? { danger: item.destructive } : {}),
      disabled: Boolean(disabled || item.disabled || item.loading),
      onClick: () => {
        // 下拉菜单项关闭后会销毁，先将焦点交回常驻触发按钮，使由此打开的弹窗能记录并还原正确的键盘焦点。
        triggerRef.current?.focus();
        item.onClick();
      },
    },
  ]);

  return (
    <fieldset
      aria-label={`${label}操作`}
      className="m-0 inline-flex items-center border-0 p-0 whitespace-nowrap"
    >
      <Space size={4} className="whitespace-nowrap">
        {inlineItems.flatMap((item, index) => {
          const isDisabled = Boolean(disabled || item.disabled || item.loading);
          const reasonId =
            isDisabled && item.disabledReason ? `${groupId}-reason-${index}` : undefined;
          const button = (
            <Button
              type="link"
              size="small"
              autoInsertSpace={false}
              danger={Boolean(item.destructive)}
              disabled={isDisabled}
              loading={Boolean(item.loading)}
              aria-label={item.label}
              aria-describedby={reasonId}
              className="px-1!"
              {...(item.icon !== undefined ? { icon: item.icon } : {})}
              onClick={(event) => {
                // 有些浏览器不会在鼠标点击时聚焦按钮，弹窗关闭后仍需回到这一行的入口。
                event.currentTarget.focus({ preventScroll: true });
                item.onClick();
              }}
            >
              {item.label}
            </Button>
          );
          const control =
            isDisabled && item.disabledReason ? (
              <Tooltip title={item.disabledReason}>
                <span className="inline-block">{button}</span>
              </Tooltip>
            ) : (
              button
            );
          return [
            ...(index > 0 && item.separatorBefore
              ? [
                  <span
                    key={`divider-${index}`}
                    aria-hidden="true"
                    className="inline-block h-3 w-px bg-[var(--ant-color-split)] align-middle"
                  />,
                ]
              : []),
            <span key={`${index}-${item.label}`} className="inline-flex items-center">
              {control}
              {reasonId && (
                <span id={reasonId} hidden>
                  {item.disabledReason}
                </span>
              )}
            </span>,
          ];
        })}
        {hasOverflow && (
          <Dropdown
            trigger={["click"]}
            disabled={Boolean(disabled)}
            placement="bottomRight"
            destroyOnHidden
            menu={{ items: menuItems }}
          >
            <Button
              ref={triggerRef}
              type="link"
              size="small"
              autoInsertSpace={false}
              className="px-1!"
              disabled={Boolean(disabled)}
              aria-label={`${label}的更多操作`}
            >
              <span>更多</span>
              <DownOutlined aria-hidden="true" className="text-[10px]" />
            </Button>
          </Dropdown>
        )}
      </Space>
    </fieldset>
  );
}
