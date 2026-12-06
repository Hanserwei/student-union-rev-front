import { ApiProblemError, isConflictError, isUnauthorizedError } from "@student-union/api-client";
import { Alert, Button, Space, Typography } from "antd";
import type { ReactElement } from "react";
import { TraceId } from "./trace-id";

interface ProblemNoticeProps {
  error: unknown;
  conflictMessage?: string | undefined;
  retryLabel?: string | undefined;
  onRetry?: (() => void) | undefined;
}

export function ProblemNotice({
  error,
  onRetry,
  conflictMessage,
  retryLabel,
}: ProblemNoticeProps): ReactElement | null {
  if (!error) return null;
  const conflict = isConflictError(error) && Boolean(onRetry);
  const reviewRequest =
    error instanceof ApiProblemError &&
    (error.instance?.startsWith("/api/v1/review/") || location.pathname.startsWith("/review/"));
  const scopeMessage =
    reviewRequest && error.status === 403
      ? "当前账号没有该城市的审核权限。"
      : reviewRequest && error.status === 404
        ? "对象不在当前城市范围内，或已被移除。"
        : undefined;
  const message =
    scopeMessage ??
    (conflict
      ? (conflictMessage ?? "数据版本已过期，已被他人修改")
      : error instanceof Error
        ? error.message
        : "请求失败，请稍后重试。");
  const conflictDetail =
    conflict && error instanceof ApiProblemError && error.detail && error.detail !== message
      ? error.detail
      : undefined;
  const fieldErrors =
    error instanceof ApiProblemError && error.status < 500 ? error.fieldErrors : [];
  const traceId = error instanceof ApiProblemError ? error.traceId : undefined;
  const unauthorized = isUnauthorizedError(error);
  const hasDescription =
    Boolean(conflictDetail) || fieldErrors.length > 0 || Boolean(traceId) || unauthorized;

  return (
    <Alert
      type={conflict ? "warning" : "error"}
      showIcon
      title={message}
      description={
        hasDescription ? (
          <Space orientation="vertical" size={4} className="w-full">
            {conflictDetail && <div>{conflictDetail}</div>}
            {fieldErrors.map(({ field, message: fieldMessage }) => (
              <div key={field + fieldMessage}>
                {field} · {fieldMessage}
              </div>
            ))}
            {traceId && <TraceId value={traceId} />}
            {unauthorized && <Typography.Link href="/login">重新登录</Typography.Link>}
          </Space>
        ) : undefined
      }
      action={
        onRetry ? (
          <Button size="small" autoInsertSpace={false} onClick={onRetry}>
            {retryLabel ??
              (conflict ? (conflictMessage ? "刷新状态" : "重新加载最新版本") : "重试")}
          </Button>
        ) : undefined
      }
    />
  );
}
