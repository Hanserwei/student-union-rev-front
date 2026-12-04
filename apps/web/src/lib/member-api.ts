import { createWebClient } from "@student-union/api-client";
import { queryOptions, type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { memberKey, meQueryOptions } from "../features/identity";
import { currentCityCode } from "./city";

type MemberFetch = ReturnType<typeof createWebClient>["fetch"];

export function useMemberKey(): string | undefined {
  return memberKey(useQuery(meQueryOptions()).data);
}

/** 与会话守卫共用第二段会员标识，切号时可取消旧请求并清除该会员的全部投影。 */
export function memberQuery<T>(
  owner: string | undefined,
  key: readonly unknown[],
  load: (client: MemberFetch, signal: AbortSignal) => Promise<{ data?: T }>,
): UseQueryOptions<T> {
  return queryOptions<T>({
    queryKey: ["me", owner, ...key],
    enabled: Boolean(owner),
    queryFn: async ({ signal }) => {
      const { data } = await load(createWebClient({ getCityCode: currentCityCode }).fetch, signal);
      if (data === undefined) throw new Error("服务未返回预期的数据。");
      return data;
    },
  });
}
