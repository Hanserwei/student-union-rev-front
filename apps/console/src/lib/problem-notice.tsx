import { ApiProblemError, isConflictError, isUnauthorizedError } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import type { ReactElement } from "react";
import { TraceId } from "./trace-id";

interface ProblemNoticeProps {
  error: unknown;
  conflictMessage?: string | undefined;
  onRetry?: (() => void) | undefined;
}

export function ProblemNotice({
  error,
  onRetry,
  conflictMessage,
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
  return (
    <div
      role="alert"
      className="grid justify-items-start gap-2 rounded-md border border-destructive/30 bg-card p-3 text-sm"
    >
      <p className="font-medium text-destructive">{message}</p>
      {conflict && error.detail && error.detail !== message && <p>{error.detail}</p>}
      {error instanceof ApiProblemError &&
        error.status < 500 &&
        error.fieldErrors.map(({ field, message }) => (
          <p key={field + message}>
            {field} · {message}
          </p>
        ))}
      {error instanceof ApiProblemError && error.traceId && <TraceId value={error.traceId} />}
      {isUnauthorizedError(error) && (
        <a href="/login" className="text-primary underline">
          重新登录
        </a>
      )}
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {conflict ? (conflictMessage ? "刷新状态" : "重新加载最新版本") : "重试"}
        </Button>
      )}
    </div>
  );
}
