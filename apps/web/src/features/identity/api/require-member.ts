import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { safeRedirect } from "../schemas/auth-search";
import { meQueryOptions } from "./session";

export async function requireMember({
  context,
  location,
}: {
  context: { queryClient: QueryClient };
  location: { href: string };
}): Promise<void> {
  const account = await context.queryClient.fetchQuery(meQueryOptions());
  if (!account)
    throw redirect({
      to: "/login",
      search: { redirect: safeRedirect(location.href) },
      replace: true,
    });
}
