import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";
import { ConsoleShell } from "../app/console-shell";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: ConsoleShell,
});
