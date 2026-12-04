import { createWebClient } from "@student-union/api-client";
import { queryOptions, type UseQueryOptions } from "@tanstack/react-query";

export const DICTIONARY_STALE_TIME = 10 * 60_000;

type PublicFetch = ReturnType<typeof createWebClient>["fetch"];

/** 查询键和请求头共用同一份城市快照，防止切城时在途响应写入新城市的缓存。 */
export function publicQuery<T>(
  city: string | undefined,
  key: readonly unknown[],
  load: (client: PublicFetch, signal: AbortSignal) => Promise<{ data?: T }>,
  staleTime?: number,
): UseQueryOptions<T> {
  return queryOptions<T>({
    queryKey: ["public", city ?? null, ...key],
    queryFn: async ({ signal }): Promise<T> => {
      const client = createWebClient({ getCityCode: () => city });
      const { data } = await load(client.fetch, signal);
      if (data === undefined) throw new Error("服务未返回预期的数据。");
      return data;
    },
    ...(staleTime !== undefined && { staleTime }),
  });
}
