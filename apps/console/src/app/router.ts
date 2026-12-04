import { QueryClient } from "@tanstack/react-query";
import { createRouter, type Router, type RouterHistory } from "@tanstack/react-router";
import { routeTree } from "../routeTree.gen";
import { RouteFailure } from "./route-failure";
import { RouteNotFound } from "./route-not-found";

export function createAppRouter(history?: RouterHistory): Router<typeof routeTree> {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  });
  return createRouter({
    routeTree,
    context: { queryClient },
    ...(history && { history }),
    defaultErrorComponent: RouteFailure,
    defaultNotFoundComponent: RouteNotFound,
    scrollRestoration: true,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
