import type { QueryClient } from "@tanstack/react-query";

const sessionRequests = new WeakMap<QueryClient, AbortController>();

/** 将上传、下载和写请求绑定到当前控制台会话，切换账号时一并中止。 */
export function consoleSessionSignal(client: QueryClient): AbortSignal {
  let controller = sessionRequests.get(client);
  if (!controller) {
    controller = new AbortController();
    sessionRequests.set(client, controller);
  }
  return controller.signal;
}

export function abortConsoleSessionRequests(client: QueryClient): void {
  sessionRequests.get(client)?.abort();
  sessionRequests.delete(client);
}
