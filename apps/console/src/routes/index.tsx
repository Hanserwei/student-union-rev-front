import { createFileRoute, redirect } from "@tanstack/react-router";
import { requireConsoleUser } from "../lib/admin-guard";
export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    await requireConsoleUser(context.queryClient);
    throw redirect({ to: "/review/listings" });
  },
});
