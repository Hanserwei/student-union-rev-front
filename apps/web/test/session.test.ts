import { QueryClient } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { changeSession, meQueryOptions } from "../src/features/identity/api/session";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function cache(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

it("会话接口的 401 表示游客", async () => {
  server.use(http.get("*/api/v1/me", () => new HttpResponse(null, { status: 401 })));
  expect(await cache().fetchQuery(meQueryOptions())).toBeNull();
});

it.each([403, 503])("会话接口返回 %i 时保留请求错误", async (status) => {
  server.use(http.get("*/api/v1/me", () => new HttpResponse(null, { status })));
  await expect(cache().fetchQuery(meQueryOptions())).rejects.toMatchObject({ status });
});

it("离线时读取会话保留网络错误", async () => {
  server.use(http.get("*/api/v1/me", () => HttpResponse.error()));
  await expect(cache().fetchQuery(meQueryOptions())).rejects.toThrow();
});

it("切换账号会中止旧查询并移除前一位会员的所有私有数据", async () => {
  const client = cache();
  const account = { userId: "next", favoriteCount: 0 };
  server.use(http.get("*/api/v1/me", () => HttpResponse.json(account)));
  const sessionKey = meQueryOptions().queryKey;
  client.setQueryData(sessionKey, () => ({ userId: "old", favoriteCount: 3 }));
  for (const scope of ["favorites", "real-shots", "invites", "referral-rewards", "reports"])
    client.setQueryData(["me", "old", scope], ["old"]);
  client.setQueryData(["public", "cd", "listings"], ["public"]);
  let finish: (result: string) => void = () => {};
  let activeSignal: AbortSignal | undefined;
  const late = new Promise<string>((resolve) => {
    finish = resolve;
  });
  const inFlight = client
    .fetchQuery({
      queryKey: ["me", "old", "favorites", "status"],
      queryFn: ({ signal }) => {
        activeSignal = signal;
        return late;
      },
    })
    .catch(() => null);

  await changeSession(client, "authenticated");
  finish("old");
  await inFlight;

  expect(activeSignal?.aborted).toBe(true);
  expect(client.getQueriesData({ queryKey: ["me"] })).toEqual([[sessionKey, account]]);
  expect(client.getQueryData(["public", "cd", "listings"])).toEqual(["public"]);
});
