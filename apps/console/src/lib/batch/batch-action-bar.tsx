import { Button, Space, Tooltip, Typography } from "antd";
import type { ReactElement } from "react";

/** 批量操作栏中的单个动作定义。 */
export interface BatchActionItem {
  /** 按钮唯一键。 */
  key: string;
  /** 按钮文案。 */
  label: string;
  /** 高风险操作（如删除、驳回、下架）使用危险样式。 */
  danger?: boolean;
  /** 主要动作使用 primary 样式，默认普通按钮。 */
  primary?: boolean;
  /** 动作是否禁用。 */
  disabled?: boolean;
  /** 禁用时的悬浮提示说明。 */
  disabledReason?: string;
  /** 点击动作回调。 */
  onClick: () => void;
}

/** 批量操作栏组件入参。 */
export interface BatchActionBarProps {
  /** 当前已勾选条数；为 0 时不渲染操作栏。 */
  selectedCount: number;
  /** 批量请求执行期间设为 true，统一禁用操作按钮与清空按钮。 */
  busy?: boolean;
  /** 操作按钮配置列表。 */
  actions: readonly BatchActionItem[];
  /** 清空全部选中的回调。 */
  onClear: () => void;
  /** 可选的辅助说明（如单批上限提示）。 */
  hint?: string;
}

/**
 * 展示在表格上方的轻量批量操作条。
 * 仅在 `selectedCount > 0` 时出现，聚合展示已选数量、清空入口及批量动作按钮组。
 */
export function BatchActionBar({
  selectedCount,
  busy = false,
  actions,
  onClear,
  hint,
}: BatchActionBarProps): ReactElement | null {
  if (selectedCount <= 0) return null;

  return (
    <section
      aria-label="批量操作栏"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ant-color-primary-border)] bg-[var(--ant-color-primary-bg)] px-3 py-2"
    >
      <Space size="small" wrap>
        <Typography.Text strong className="tabular-nums">
          已选 {selectedCount} 项
        </Typography.Text>
        {hint && (
          <Typography.Text type="secondary" className="text-xs">
            {hint}
          </Typography.Text>
        )}
        <Button
          type="link"
          size="small"
          autoInsertSpace={false}
          disabled={busy}
          onClick={onClear}
          className="px-1!"
        >
          清空选择
        </Button>
      </Space>
      <Space size="small" wrap>
        {actions.map((action) => {
          const isDisabled = busy || Boolean(action.disabled);
          const button = (
            <Button
              key={action.key}
              size="small"
              autoInsertSpace={false}
              type={action.primary ? "primary" : "default"}
              danger={Boolean(action.danger)}
              disabled={isDisabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          );
          if (action.disabled && action.disabledReason && !busy) {
            return (
              <Tooltip key={action.key} title={action.disabledReason}>
                <span className="inline-block">{button}</span>
              </Tooltip>
            );
          }
          return button;
        })}
      </Space>
    </section>
  );
}
