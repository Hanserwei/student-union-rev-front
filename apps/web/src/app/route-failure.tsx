import { ApiProblemError } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { TraceId } from "../lib/trace-id";

export function RouteFailure({ error, reset }: ErrorComponentProps): ReactElement {
  const router = useRouter();
  return (
    <section role="alert" className="mx-auto grid max-w-xl gap-5 p-8">
      <h1 className="text-2xl font-semibold">暂时无法打开此页面</h1>
      <p>请检查网络连接后重试。</p>
      {error instanceof ApiProblemError && error.traceId && <TraceId value={error.traceId} />}
      <Button
        onClick={() => {
          void router.invalidate().then(reset);
        }}
      >
        重试
      </Button>
    </section>
  );
}
