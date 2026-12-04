import { Toaster } from "@student-union/ui";
import { useQueryClient } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import { type ReactElement, useEffect } from "react";
import { useAppearance } from "../lib/appearance";
import { watchConsoleSession } from "../lib/session";

export function ConsoleRoot(): ReactElement {
  const client = useQueryClient();
  const theme = useAppearance((state) => state.theme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  // 多标签页共享会话 Cookie。重新挂载应用同时销毁路由上下文、未完成的表单与私有 Blob。
  useEffect(() => watchConsoleSession(client, () => location.replace("/login")), [client]);
  return (
    <>
      <Outlet />
      <Toaster />
    </>
  );
}
