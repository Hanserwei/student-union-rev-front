import { CopyOutlined } from "@ant-design/icons";
import { Button, Space, Tooltip, Typography } from "antd";
import { type MouseEvent, type ReactElement, useState } from "react";

export function TraceId({ value }: { value: string }): ReactElement {
  const [feedback, setFeedback] = useState<{ value: string; message: string }>();
  async function copy(event: MouseEvent<HTMLElement>): Promise<void> {
    // 阻断冒泡，避免表格行内的复制按钮误触发表格整行详情点击。
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ value, message: "已复制" });
    } catch {
      setFeedback({ value, message: "请选中编号手动复制" });
    }
  }
  return (
    <Space orientation="vertical" size={2} className="max-w-full">
      <Space size={4} className="max-w-full">
        <Typography.Text code className="max-w-full truncate text-xs">
          {value}
        </Typography.Text>
        <Tooltip title={`复制追踪编号 · ${value}`}>
          <Button
            type="text"
            size="small"
            icon={<CopyOutlined aria-hidden="true" />}
            aria-label="复制追踪编号"
            onClick={(event) => void copy(event)}
          />
        </Tooltip>
      </Space>
      {feedback?.value === value && (
        <Typography.Text type="secondary" className="text-xs">
          <span role="status">{feedback.message}</span>
        </Typography.Text>
      )}
    </Space>
  );
}
