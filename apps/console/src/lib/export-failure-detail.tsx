import { CloudDownloadOutlined } from "@ant-design/icons";
import { ApiProblemError, isUnauthorizedError } from "@student-union/api-client";
import { Button, Space, Typography } from "antd";
import type { ReactElement } from "react";
import { TraceId } from "./trace-id";

export interface ExportFailureDetailProps {
  error: unknown;
  quickExport?: boolean;
  onFallbackAsyncExport?: (() => void) | undefined;
}

/** 统一渲染导出失败通知详情：包含中文错误、缩小筛选引导、异步导出切换入口与可复制 `traceId`。 */
export function ExportFailureDetail({
  error,
  quickExport = false,
  onFallbackAsyncExport,
}: ExportFailureDetailProps): ReactElement {
  const isProblem = error instanceof ApiProblemError;
  const message = error instanceof Error ? error.message : "导出失败，请稍后重试。";
  const isLimitError =
    quickExport &&
    isProblem &&
    error.status === 400 &&
    error.code === "BUSINESS_ERROR" &&
    /(?:最多|超过|超出).*行|行.*上限/.test(message);
  const needsNarrowHint =
    isLimitError && !message.includes("缩小筛选") && !message.includes("筛选范围");
  const fieldErrors = isProblem && error.status < 500 ? error.fieldErrors : [];
  const traceId = isProblem ? error.traceId : undefined;
  const unauthorized = isUnauthorizedError(error);

  return (
    <Space orientation="vertical" size={4} className="w-full">
      <div>{message}</div>
      {needsNarrowHint && (
        <Typography.Text type="secondary" className="text-xs">
          请尝试缩小筛选范围（如时间区间、城市或关键词）后重新导出。
        </Typography.Text>
      )}
      {isLimitError && onFallbackAsyncExport && (
        <div>
          <Button
            size="small"
            type="link"
            className="p-0!"
            autoInsertSpace={false}
            icon={<CloudDownloadOutlined aria-hidden="true" />}
            onClick={onFallbackAsyncExport}
          >
            改用异步大数据导出（Excel .xlsx）
          </Button>
        </div>
      )}
      {fieldErrors.map(({ field, message: fieldMessage }) => (
        <div key={`${field}-${fieldMessage}`} className="text-xs">
          {field} · {fieldMessage}
        </div>
      ))}
      {traceId && <TraceId value={traceId} />}
      {unauthorized && <Typography.Link href="/login">重新登录</Typography.Link>}
    </Space>
  );
}
