import { ApiProblemError } from "@student-union/api-client";
import { Card } from "@student-union/ui";
import { RadioTower } from "lucide-react";
import type { ReactElement } from "react";
import { TraceId } from "../../../lib/trace-id";

interface ProbePanelProps {
  title: string;
  path: string;
  response: { status: number; requestId: string | null } | undefined;
  error?: Error | null;
}

export function ProbePanel({ title, path, response, error }: ProbePanelProps): ReactElement {
  const problem = error instanceof ApiProblemError ? error : undefined;
  const status = problem?.status ?? response?.status;
  const id = problem?.traceId ?? response?.requestId;
  const state = error ? "error" : response ? "success" : "pending";
  return (
    <Card className="console-panel">
      <div className="panel-title">
        <RadioTower size={20} aria-hidden="true" />
        <h2>{title}</h2>
        <span className="status-light" role="status" data-state={state}>
          {error ? "连接失败" : response ? "已连通" : "检测中"}
        </span>
      </div>
      <dl className="diagnostics">
        <dt>请求路径</dt>
        <dd>
          <code>GET {path}</code>
        </dd>
        <dt>HTTP 状态</dt>
        <dd>{status ?? "—"}</dd>
        <dt>{problem ? "traceId" : "X-Request-Id"}</dt>
        <dd>{id ? <TraceId value={id} /> : "—"}</dd>
      </dl>
      {error && (
        <p role="alert" className="text-sm text-muted-foreground">
          服务暂时无法连接，请稍后重新检测。
        </p>
      )}
    </Card>
  );
}
