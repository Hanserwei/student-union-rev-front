import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined } from "@ant-design/icons";
import { Button, Card, Space, Tag } from "antd";
import type { ReactElement, ReactNode } from "react";

interface RepeatableItemCardProps {
  index: number;
  summary: ReactNode;
  badges?: ReactNode;
  removeLabel: string;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  children: ReactNode;
}

/**
 * 动态列表的单条记录卡片：把序号、实时摘要、排序与移除操作收束到独立顶栏，
 * 避免操作按钮混入表单字段网格被拉伸变形。
 */
export function RepeatableItemCard({
  index,
  summary,
  badges,
  removeLabel,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
  children,
}: RepeatableItemCardProps): ReactElement {
  return (
    <Card
      size="small"
      type="inner"
      role="group"
      aria-label={`第 ${index + 1} 项`}
      title={
        <Space size="small" wrap className="min-w-0">
          <Tag variant="filled" className="m-0! font-mono text-xs tabular-nums">
            #{index + 1}
          </Tag>
          <span className="min-w-0 truncate text-sm font-medium">{summary}</span>
          {badges}
        </Space>
      }
      extra={
        <Space size={4}>
          {onMoveUp && onMoveDown && (
            <>
              <Button
                htmlType="button"
                type="text"
                size="small"
                icon={<ArrowUpOutlined aria-hidden="true" />}
                disabled={!canMoveUp}
                aria-label={`上移第 ${index + 1} 项`}
                title="上移"
                onClick={onMoveUp}
              />
              <Button
                htmlType="button"
                type="text"
                size="small"
                icon={<ArrowDownOutlined aria-hidden="true" />}
                disabled={!canMoveDown}
                aria-label={`下移第 ${index + 1} 项`}
                title="下移"
                onClick={onMoveDown}
              />
            </>
          )}
          <Button
            htmlType="button"
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined aria-hidden="true" />}
            onClick={onRemove}
          >
            {removeLabel}
          </Button>
        </Space>
      }
    >
      {children}
    </Card>
  );
}
