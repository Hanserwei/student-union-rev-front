import { createFileRoute, redirect } from "@tanstack/react-router";
// 保留旧版工作台书签，目标路由负责管理员门控。
export const Route = createFileRoute("/admin-probe")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/regions" });
  },
});
