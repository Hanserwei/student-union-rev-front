import { PlusOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Space, Tag, Typography } from "antd";
import { type ReactElement, type ReactNode, useId } from "react";

interface RepeatableSectionProps {
  title: string;
  description: string;
  icon: ReactNode;
  count: number;
  addLabel: string;
  onAdd: () => void;
  headerActions?: ReactNode;
  notice?: ReactNode;
  emptyText: string;
  error?: ReactNode;
  children: ReactNode;
}

/**
 * B 端动态列表区块容器：统一提供标题、数量徽标、说明文案、空态引导与右上角新增入口，
 * 避免多个可增删列表各自散落裸按钮与无层次分隔线。
 */
export function RepeatableSection({
  title,
  description,
  icon,
  count,
  addLabel,
  onAdd,
  headerActions,
  notice,
  emptyText,
  error,
  children,
}: RepeatableSectionProps): ReactElement {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <Card
        size="small"
        title={
          <div className="flex min-w-0 items-start gap-2.5 py-1">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-[var(--ant-color-primary-bg)] text-[var(--ant-color-primary)]"
            >
              {icon}
            </span>
            <div className="grid min-w-0 gap-0.5">
              <Space size="small" wrap>
                <h2 id={titleId} className="m-0 text-base font-semibold tracking-tight">
                  {title}
                </h2>
                <Tag
                  variant="filled"
                  color={count > 0 ? "processing" : "default"}
                  className="tabular-nums"
                >
                  共 {count} 项
                </Tag>
              </Space>
              <Typography.Text type="secondary" className="text-xs font-normal whitespace-normal">
                {description}
              </Typography.Text>
            </div>
          </div>
        }
        extra={
          <Space size="small" wrap>
            {headerActions}
            <Button
              htmlType="button"
              size="small"
              icon={<PlusOutlined aria-hidden="true" />}
              onClick={onAdd}
            >
              {addLabel}
            </Button>
          </Space>
        }
      >
        <div className="grid gap-3">
          {notice}
          {count === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />
          ) : (
            <div className="grid gap-3">{children}</div>
          )}
          {error}
        </div>
      </Card>
    </section>
  );
}
