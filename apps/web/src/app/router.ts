import { ApiProblemError } from "@student-union/api-client";
import { QueryClient } from "@tanstack/react-query";
import { createRouter, type Router, type RouterHistory } from "@tanstack/react-router";
import { routeTree } from "../routeTree.gen";
import { RouteFailure } from "./route-failure";

export function createAppRouter(history?: RouterHistory): Router<typeof routeTree> {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry:
          import.meta.env.MODE === "test"
            ? false
            : (count, error) =>
                count < 1 && (!(error instanceof ApiProblemError) || error.status >= 500),
      },
    },
  });
  return createRouter({
    routeTree,
    scrollRestoration: true,
    context: { queryClient },
    ...(history && { history }),
    defaultErrorComponent: RouteFailure,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
