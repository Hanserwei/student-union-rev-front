import { ApiProblemError, createWebClient } from "@student-union/api-client";
import type { QueryClient } from "@tanstack/react-query";
import { changeSession, memberKey, meQueryOptions } from "./session";

type AuthFetch = ReturnType<typeof createWebClient>["fetch"];
export type AuthWrite<T> = (client: AuthFetch) => Promise<T>;

/** 网络中断或 CSRF 轮换失败时，认证 POST 可能已生效。核对身份后按需清缓存，并保留原始错误。 */
export async function sessionWrite<T>(
  queryClient: QueryClient,
  city: string | undefined,
  send: AuthWrite<T>,
): Promise<T> {
  try {
    return await send(createWebClient({ getCityCode: () => city }).fetch);
  } catch (error) {
    if (!(error instanceof ApiProblemError) || error.status >= 500) {
      const options = meQueryOptions();
      const previous = queryClient.getQueryData(options.queryKey);
      try {
        await queryClient.cancelQueries({ queryKey: options.queryKey });
        const current = await queryClient.fetchQuery({ ...options, staleTime: 0 });
        if (memberKey(current) !== memberKey(previous)) {
          await changeSession(queryClient, current ? "authenticated" : "guest");
        }
      } catch {
        // 无法确认 Cookie 归属时，先移除旧账号数据；再次读取的故障留在会话查询中。
        await changeSession(queryClient, "authenticated").catch(() => undefined);
      }
    }
    throw error;
  }
}
