import { createFileRoute, redirect } from "@tanstack/react-router";
import { requireConsoleUser } from "../lib/admin-guard";
import { consoleHome } from "../lib/session";
export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const { session } = await requireConsoleUser(context.queryClient);
    throw redirect({ to: consoleHome(session) });
  },
});
