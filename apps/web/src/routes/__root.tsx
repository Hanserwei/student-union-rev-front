import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";
import { WebShell } from "../app/web-shell";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: WebShell,
});
