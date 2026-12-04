import { ApiProblemError } from "@student-union/api-client";
import type { ReactElement } from "react";
import { TraceId } from "../../../lib/trace-id";

export function ProbeError({ error }: { error: Error }): ReactElement {
  const problem = error instanceof ApiProblemError ? error : undefined;
  return (
    <div className="grid gap-2" role="alert">
      <p className="text-sm text-muted-foreground">
        {problem && problem.status < 500
          ? problem.detail || "请求未通过，请重新选择城市后重试。"
          : "服务暂时无法连接，请稍后重新检测。"}
      </p>
      {problem?.traceId && (
        <div>
          <span className="detail-label">traceId</span>
          <TraceId value={problem.traceId} />
        </div>
      )}
    </div>
  );
}
