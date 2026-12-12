import { ApiProblemError } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import { CircleAlert, FileQuestionMark, RotateCw } from "lucide-react";
import type { ReactElement } from "react";
import { TraceId } from "./trace-id";

export function QueryError({ error, retry }: { error: unknown; retry: () => void }): ReactElement {
  const problem = error instanceof ApiProblemError ? error : undefined;
  const missing = problem?.status === 404;
  const Icon = missing ? FileQuestionMark : CircleAlert;
  return (
    <section
      role="alert"
      className="grid min-w-0 justify-items-center gap-2 rounded-2xl bg-surface-subtle px-4 py-7 text-center wrap-anywhere"
    >
      <span className="mb-1 grid size-12 place-items-center rounded-full bg-warning-soft text-warning-soft-foreground">
        <Icon aria-hidden size={23} strokeWidth={1.7} />
      </span>
      <h2 className="font-semibold">{missing ? "内容不存在或已下架" : "暂时无法加载"}</h2>
      {!missing && (
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          {problem?.message ?? "请检查网络连接后重试。"}
        </p>
      )}
      {problem && problem.status >= 500 && problem.traceId && <TraceId value={problem.traceId} />}
      <div className="mt-1 flex flex-wrap justify-center gap-2">
        <Button
          type="button"
          variant="ghost"
          className="rounded-full bg-card px-5 text-primary"
          onClick={retry}
        >
          <RotateCw size={15} aria-hidden />
          重试
        </Button>
        {missing && (
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-primary active:bg-accent"
          >
            返回车库
          </Link>
        )}
      </div>
    </section>
  );
}
