import { type components, createWebClient, isUnauthorizedError } from "@student-union/api-client";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { currentCityCode } from "../../../lib/city";
import { clearTelegram } from "../auth/pending-telegram";

type Account = components["schemas"]["MyAccount"];
const sessionKey = ["me", "session"] as const;
let sessionChannel: BroadcastChannel | undefined;

/** 会员对象允许缺少 userId；显式账号切换仍会清除整个私有缓存。 */
export function memberKey(account: Account | null | undefined): string | undefined {
  if (!account) return undefined;
  return account.userId ?? (account.username ? `username:${account.username}` : "authenticated");
}

/** 各标签页共享 Cookie，只广播失效通知。每个页面仍通过 /me 向服务端确认身份。 */
export function watchSessionChanges(client: QueryClient): () => void {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const channel = new BroadcastChannel("su.web.session");
  sessionChannel = channel;
  channel.onmessage = (event) => {
    if (event.data === "profile-updated") void invalidateProfiles(client);
    if (event.data === "changed") {
      // 网络故障会保留在会话查询的错误态，由页面提供重试。
      void replaceSession(client, "authenticated").catch(() => undefined);
    }
  };
  return () => {
    channel.close();
    if (sessionChannel === channel) sessionChannel = undefined;
  };
}

/** 会话属于整个站点。只有 401 是已知游客，网络故障和拒绝访问须交给错误视图。 */
export function meQueryOptions(): ReturnType<typeof queryOptions<Account | null>> {
  return queryOptions<Account | null>({
    queryKey: sessionKey,
    async queryFn({ signal }) {
      try {
        const client = createWebClient({ getCityCode: currentCityCode });
        const { data } = await client.fetch.GET("/api/v1/me", { signal, cache: "no-store" });
        if (!data) throw new Error("未收到账号信息。");
        return data;
      } catch (error) {
        if (isUnauthorizedError(error)) return null;
        throw error;
      }
    },
  });
}

/** 认证写请求已轮换 CSRF。先阻止旧请求回填，再移除私有数据，保留正在观察会话的组件。 */
export async function changeSession(
  client: QueryClient,
  state: "authenticated" | "guest",
): Promise<void> {
  sessionChannel?.postMessage("changed");
  await replaceSession(client, state);
}

async function replaceSession(
  client: QueryClient,
  state: "authenticated" | "guest",
): Promise<void> {
  clearTelegram();
  await client.cancelQueries({ queryKey: ["me"] });
  client.removeQueries({ queryKey: ["me"], predicate: (query) => query.queryKey[1] !== "session" });
  const mutations = client.getMutationCache();
  for (const mutation of mutations.findAll({ mutationKey: ["me"] })) mutations.remove(mutation);
  client.setQueryData(sessionKey, null);
  if (state === "authenticated") {
    await client.fetchQuery({ ...meQueryOptions(), staleTime: 0 });
  }
}

/** 本人资料变更也会改变报告作者、排行与出价人投影。跨标签页广播失效，不复制私人资料。 */
export async function refreshProfile(client: QueryClient): Promise<void> {
  sessionChannel?.postMessage("profile-updated");
  await invalidateProfiles(client);
}

function invalidateProfiles(client: QueryClient): Promise<void> {
  return client.invalidateQueries({
    predicate: ({ queryKey: [scope, , resource] }) =>
      scope === "me" ||
      (scope === "public" && (resource === "report" || resource === "listing-reports")),
  });
}
