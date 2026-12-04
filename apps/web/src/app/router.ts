import { ApiProblemError, isUnauthorizedError } from "@student-union/api-client";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter, type Router, type RouterHistory } from "@tanstack/react-router";
import { changeSession, memberKey, meQueryOptions } from "../features/identity/api/session";
import { routeTree } from "../routeTree.gen";
import { RouteFailure } from "./route-failure";
import { RouteNotFound } from "./route-not-found";

export function createAppRouter(history?: RouterHistory): Router<typeof routeTree> {
  const queryCache = new QueryCache({
    onError(error, query) {
      const [scope, owner] = query.queryKey;
      const current = queryClient.getQueryData(meQueryOptions().queryKey);
      // 已过期请求的 401 不应登出刚登录的另一位会员。
      if (scope === "me" && current && owner === memberKey(current) && isUnauthorizedError(error)) {
        void changeSession(queryClient, "guest").then(refreshGuard);
      }
    },
    onSuccess(_data, query) {
      if (query.queryKey[0] !== "me" || query.queryKey[1] !== "session") return;
      const session = queryClient.getQueryData(meQueryOptions().queryKey);
      // Cookie 可能在另一标签页过期或更换，丢弃与本次会话不匹配的投影。
      queryClient.removeQueries({
        queryKey: ["me"],
        predicate: (other) => other !== query && other.queryKey[1] !== memberKey(session),
      });
      if (session === null) refreshGuard();
    },
  });
  const queryClient: QueryClient = new QueryClient({
    queryCache,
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
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
    context: { queryClient },
    ...(history && { history }),
    defaultErrorComponent: RouteFailure,
    defaultNotFoundComponent: RouteNotFound,
  });
  function refreshGuard(): void {
    const { pathname } = router.state.location;
    const protectedPage =
      pathname.startsWith("/me/") || pathname === "/auctions" || pathname.startsWith("/auctions/");
    if (protectedPage && router.state.status === "idle") {
      void router.invalidate();
    }
  }
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
