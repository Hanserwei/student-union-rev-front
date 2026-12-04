import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import type { ReactElement } from "react";
import { type ConsoleAccount, consoleHome, hasConsoleAccess } from "../../lib/session";
import { LogoutButton } from "./logout-button";

export function ForbiddenPage({ account }: { account: ConsoleAccount | null }): ReactElement {
  const admin = account?.roles?.includes("ADMIN");
  const reviewer = account && hasConsoleAccess(account);
  return (
    <main className="mx-auto mt-[14vh] grid max-w-md gap-4 rounded-lg border bg-card p-7">
      <ShieldAlert aria-hidden="true" className="text-warning" />
      <p className="font-mono text-sm text-muted-foreground">403</p>
      <h1 className="text-xl font-semibold" role="alert">
        {admin
          ? "当前操作未获授权"
          : reviewer
            ? "当前账号没有管理员权限"
            : "当前账号无控制台访问权限"}
      </h1>
      <div className="flex items-center gap-4">
        {reviewer && (
          <Link className="text-primary underline" to={consoleHome(account)}>
            {admin ? "返回工作台总览" : "返回审核工作台"}
          </Link>
        )}
        {account ? <LogoutButton /> : <Link to="/login">登录</Link>}
      </div>
    </main>
  );
}
