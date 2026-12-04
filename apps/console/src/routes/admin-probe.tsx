import { createFileRoute } from "@tanstack/react-router";
import { AdminProbePage, adminProbeOptions } from "../features/connectivity";
import { handleAccessError, requireAdmin } from "../lib/admin-guard";

export const Route = createFileRoute("/admin-probe")({
  beforeLoad: ({ context }) => requireAdmin(context.queryClient),
  loader: ({ context }) =>
    context.queryClient.fetchQuery(adminProbeOptions).catch(handleAccessError),
  component: AdminProbePage,
});
