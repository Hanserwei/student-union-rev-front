import { useNavigate } from "@tanstack/react-router";
import { Button, Result, Space, Typography } from "antd";
import type { ReactElement } from "react";
import { type ConsoleAccount, consoleHome, hasConsoleAccess } from "../../lib/session";
import { LogoutButton } from "./logout-button";

export function ForbiddenPage({ account }: { account: ConsoleAccount | null }): ReactElement {
  const navigate = useNavigate();
  const admin = account?.roles?.includes("ADMIN");
  const reviewer = account && hasConsoleAccess(account);
  const message = admin
    ? "当前操作未获授权"
    : reviewer
      ? "当前账号没有管理员权限"
      : "当前账号无控制台访问权限";
  return (
    <main className="mx-auto mt-[10vh] max-w-lg px-4">
      <Result
        status="403"
        title={
          <Typography.Title level={3} role="alert" className="m-0!">
            {message}
          </Typography.Title>
        }
        subTitle="403"
        extra={
          <Space size="middle">
            {reviewer && (
              <Button
                type="primary"
                href={consoleHome(account)}
                onClick={(event) => {
                  event.preventDefault();
                  void navigate({ to: consoleHome(account) });
                }}
              >
                {admin ? "返回工作台总览" : "返回审核工作台"}
              </Button>
            )}
            {account ? (
              <LogoutButton />
            ) : (
              <Button
                type="primary"
                href="/login"
                onClick={(event) => {
                  event.preventDefault();
                  void navigate({ to: "/login" });
                }}
              >
                登录
              </Button>
            )}
          </Space>
        }
      />
    </main>
  );
}
