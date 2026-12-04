import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { ProblemNotice } from "../lib/problem-notice";

export function RouteFailure({ error, reset }: ErrorComponentProps): ReactElement {
  const router = useRouter();
  return (
    <main className="mx-auto grid max-w-xl gap-4 p-8">
      <h1 className="text-xl font-semibold">暂时无法打开此页面</h1>
      <ProblemNotice error={error} onRetry={() => void router.invalidate().then(reset)} />
    </main>
  );
}
