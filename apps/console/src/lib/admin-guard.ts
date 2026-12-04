import { isForbiddenError, isUnauthorizedError } from "@student-union/api-client";
import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { publicClient } from "./clients";

export function handleAccessError(error: unknown): never {
  if (isUnauthorizedError(error)) throw redirect({ to: "/", search: { access: "session" } });
  if (isForbiddenError(error)) throw redirect({ to: "/", search: { access: "denied" } });
  throw error;
}

export async function requireAdmin(queryClient: QueryClient): Promise<void> {
  // 每次进入管理探针都向服务端确认当前会话，角色变更后也不能使用旧缓存放行。
  const session = await queryClient
    .fetchQuery({
      ...publicClient.query.queryOptions("get", "/api/v1/me"),
      staleTime: 0,
    })
    .catch(handleAccessError);
  if (!session.roles?.includes("ADMIN")) throw redirect({ to: "/", search: { access: "denied" } });
}
