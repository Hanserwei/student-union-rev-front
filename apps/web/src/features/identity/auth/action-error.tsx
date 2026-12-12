import { ApiProblemError } from "@student-union/api-client";
import type { ReactElement } from "react";
import { TraceId } from "../../../lib/trace-id";

export function ActionError({
  error,
  unauthorizedMessage,
}: {
  error: unknown;
  unauthorizedMessage?: string;
}): ReactElement | null {
  if (!error) return null;
  const problem = error instanceof ApiProblemError ? error : undefined;
  const message =
    problem?.status === 401 && unauthorizedMessage
      ? unauthorizedMessage
      : (problem?.message ?? "操作未完成，请检查网络后重试。");
  return (
    <div
      role="alert"
      className="grid min-w-0 gap-1 rounded-lg bg-destructive-soft px-3.5 py-3 text-sm leading-relaxed text-destructive-soft-foreground wrap-anywhere"
    >
      {message}
      {problem && problem.status >= 500 && problem.traceId && <TraceId value={problem.traceId} />}
    </div>
  );
}
