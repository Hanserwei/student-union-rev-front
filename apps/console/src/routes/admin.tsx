import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ConsoleShell } from "../app/console-shell";
import { requireAdmin } from "../lib/admin-guard";

export const Route = createFileRoute("/admin")({
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  component: () => (
    <ConsoleShell session={Route.useRouteContext().session}>
      <Outlet />
    </ConsoleShell>
  ),
});
