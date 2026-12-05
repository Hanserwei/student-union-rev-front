import { InfoCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Space, Tag, Tooltip } from "antd";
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
 * B 端动态列表区块容器：统一提供标题、数量徽标、悬浮说明、空态引导与右上角新增入口，
 * 避免多个可增删列表各自散落裸按钮或堆砌大段说明文字。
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
        classNames={{ header: "gap-4" }}
        title={
          <div className="flex min-w-0 items-center gap-2.5 py-0.5 pr-3">
            <span
              aria-hidden="true"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-[var(--ant-color-primary-bg)] text-[var(--ant-color-primary)]"
            >
              {icon}
            </span>
            <Space size="small" wrap align="center">
              <h2 id={titleId} className="m-0 text-base font-semibold tracking-tight">
                {title}
              </h2>
              <Tag
                variant="filled"
                color={count > 0 ? "processing" : "default"}
                className="m-0! tabular-nums"
              >
                共 {count} 项
              </Tag>
              {description && (
                <Tooltip title={description}>
                  <InfoCircleOutlined
                    aria-label={description}
                    className="cursor-help text-sm text-[var(--ant-color-text-secondary)]"
                  />
                </Tooltip>
              )}
            </Space>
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
