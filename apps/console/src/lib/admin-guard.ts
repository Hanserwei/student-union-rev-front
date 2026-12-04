import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { type ConsoleAccount, hasConsoleAccess, readSession } from "./session";

export async function requireConsoleUser(
  client: QueryClient,
): Promise<{ session: ConsoleAccount }> {
  const session = await readSession(client);
  if (!session) throw redirect({ to: "/login" });
  if (!hasConsoleAccess(session)) throw redirect({ to: "/forbidden" });
  return { session };
}

export async function requireAdmin(client: QueryClient): Promise<{ session: ConsoleAccount }> {
  const context = await requireConsoleUser(client);
  if (!context.session.roles?.includes("ADMIN")) throw redirect({ to: "/forbidden" });
  return context;
}
