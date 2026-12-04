import { createFileRoute, redirect } from "@tanstack/react-router";
import { LoginPage } from "../features/identity";
import { hasConsoleAccess, readSession } from "../lib/session";
export const Route = createFileRoute("/login")({
  beforeLoad: async ({ context }) => {
    const session = await readSession(context.queryClient);
    if (session)
      throw redirect({ to: hasConsoleAccess(session) ? "/review/listings" : "/forbidden" });
  },
  component: LoginPage,
});
