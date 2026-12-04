import { createFileRoute, redirect } from "@tanstack/react-router";
import { LoginPage } from "../features/identity";
import { consoleHome, readSession } from "../lib/session";
export const Route = createFileRoute("/login")({
  beforeLoad: async ({ context }) => {
    const session = await readSession(context.queryClient);
    if (session) throw redirect({ to: consoleHome(session) });
  },
  component: LoginPage,
});
