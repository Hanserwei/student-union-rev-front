import { useNavigate } from "@tanstack/react-router";
import { Button, Result, Typography } from "antd";
import type { ReactElement } from "react";

export function RouteNotFound(): ReactElement {
  const navigate = useNavigate();
  return (
    <main className="mx-auto mt-[10vh] max-w-lg px-4">
      <Result
        status="404"
        title="404"
        subTitle={
          <Typography.Title level={3} className="m-0!">
            页面不存在或已迁移
          </Typography.Title>
        }
        extra={
          <Button
            type="primary"
            href="/"
            role="button"
            onClick={(event) => {
              event.preventDefault();
              void navigate({ to: "/" });
            }}
          >
            返回控制台首页
          </Button>
        }
      />
    </main>
  );
}
