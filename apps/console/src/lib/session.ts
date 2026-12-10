import { type components, isUnauthorizedError } from "@student-union/api-client";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { useTransferDrawer } from "../features/transfer";
import { publicClient } from "./clients";
import { abortConsoleSessionRequests } from "./session-requests";

export type ConsoleAccount = components["schemas"]["MyAccount"];
const privateKey = ["console"] as const;
const channelName = "su.console.session";
const sessionChannels = new WeakMap<QueryClient, BroadcastChannel>();

export function hasConsoleAccess(account: ConsoleAccount): boolean {
  return account.roles?.some((role) => role === "ADMIN" || role === "REVIEWER") ?? false;
}

export function consoleHome(
  account: ConsoleAccount,
): "/admin/dashboard" | "/review/listings" | "/forbidden" {
  if (account.roles?.includes("ADMIN")) return "/admin/dashboard";
  return hasConsoleAccess(account) ? "/review/listings" : "/forbidden";
}

const sessionQuery = queryOptions({
  queryKey: [...privateKey, "session"],
  queryFn: async ({ signal }): Promise<ConsoleAccount | null> => {
    try {
      const { data } = await publicClient.fetch.GET("/api/v1/me", { signal, cache: "no-store" });
      if (!data) throw new Error("未收到当前账号信息。");
      return data;
    } catch (error) {
      if (isUnauthorizedError(error)) return null;
      throw error;
    }
  },
});

export async function clearConsoleCache(client: QueryClient): Promise<void> {
  abortConsoleSessionRequests(client);
  useTransferDrawer.getState().reset();
  // 在移除私有数据前取消旧请求，避免切换账号后由慢响应回填原主体资料。
  await client.cancelQueries({ queryKey: privateKey });
  client.removeQueries({ queryKey: privateKey });
  client.getMutationCache().clear();
}

export async function readSession(client: QueryClient): Promise<ConsoleAccount | null> {
  const previous = client.getQueryData(sessionQuery.queryKey);
  const session = await client.fetchQuery({ ...sessionQuery, staleTime: 0 });
  if (
    previous &&
    (previous.userId !== session?.userId ||
      previous.username !== session?.username ||
      previous.roles?.join() !== session?.roles?.join())
  ) {
    await clearConsoleCache(client);
    client.setQueryData(sessionQuery.queryKey, session);
  }
  return session;
}

export async function sessionChanged(client: QueryClient): Promise<void> {
  await clearConsoleCache(client);
  if (typeof BroadcastChannel !== "undefined") {
    // 同一标签页复用订阅通道，防止把自己的登录通知当作外部切号而取消新会话查询。
    const listening = sessionChannels.get(client);
    const channel = listening ?? new BroadcastChannel(channelName);
    channel.postMessage("changed");
    if (!listening) channel.close();
  }
}

export function watchConsoleSession(client: QueryClient, onChange: () => void): () => void {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const channel = new BroadcastChannel(channelName);
  sessionChannels.set(client, channel);
  channel.onmessage = (event) => {
    if (event.data === "changed") void clearConsoleCache(client).then(onChange);
  };
  return () => {
    if (sessionChannels.get(client) === channel) sessionChannels.delete(client);
    channel.close();
  };
}
