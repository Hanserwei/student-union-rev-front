import { ApiProblemError } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import { CircleAlert } from "lucide-react";
import type { ReactElement } from "react";
import { TraceId } from "./trace-id";

export function QueryError({ error, retry }: { error: unknown; retry: () => void }): ReactElement {
  const problem = error instanceof ApiProblemError ? error : undefined;
  const missing = problem?.status === 404;
  return (
    <section
      role="alert"
      className="grid justify-items-start gap-2 rounded-xl border border-border bg-card p-4"
    >
      <CircleAlert aria-hidden="true" size={18} className="text-muted-foreground" />
      <h2 className="font-semibold">{missing ? "内容不存在或已下架" : "暂时无法加载"}</h2>
      {!missing && (
        <p className="text-sm text-muted-foreground">
          {problem?.message ?? "请检查网络连接后重试。"}
        </p>
      )}
      {problem && problem.status >= 500 && problem.traceId && <TraceId value={problem.traceId} />}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={retry}>
          重试
        </Button>
        {missing && (
          <Link to="/" className="inline-flex min-h-11 items-center px-3 text-sm text-primary">
            返回车库
          </Link>
        )}
      </div>
    </section>
  );
}
