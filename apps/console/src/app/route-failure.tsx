import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { Result, Typography } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../lib/problem-notice";

export function RouteFailure({ error, reset }: ErrorComponentProps): ReactElement {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-2xl p-6">
      <Result
        status="error"
        title={
          <Typography.Title level={3} className="m-0!">
            暂时无法打开此页面
          </Typography.Title>
        }
      >
        <ProblemNotice error={error} onRetry={() => void router.invalidate().then(reset)} />
      </Result>
    </main>
  );
}
