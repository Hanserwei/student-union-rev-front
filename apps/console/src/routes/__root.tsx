import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";
import { ConsoleRoot } from "../app/console-root";
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: ConsoleRoot,
});
