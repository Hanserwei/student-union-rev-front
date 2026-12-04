import { type components, createWebClient } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";
import type { AuctionScope } from "../hooks/use-auction-scope";
import type { LobbySearch, MyAuctionSearch } from "../schemas/auction-search";

type Schemas = components["schemas"];
export interface TimedResult<T> {
  data: T;
  serverOffsetMs: number;
}

export function auctionKey({ owner, city }: AuctionScope): readonly unknown[] {
  return ["me", owner, "auctions", city ?? null];
}
export function auctionClient({ city }: AuctionScope): ReturnType<typeof createWebClient>["fetch"] {
  return createWebClient({ getCityCode: () => city }).fetch;
}

function withServerClock<T>(data: T | undefined, response: Response): TimedResult<T> {
  if (!data) throw new Error("未收到场次信息。");
  // HTTP Date 与本次响应一同取样，设备的时钟偏移不会改变服务端给出的延时窗。
  const date = Date.parse(response.headers.get("Date") ?? "");
  return { data, serverOffsetMs: Number.isFinite(date) ? date - Date.now() : 0 };
}

export function lobbyOptions(
  scope: AuctionScope,
  { tab, page, size }: LobbySearch,
): UseQueryOptions<TimedResult<Schemas["PageResultAuctionCard"]>> {
  const query = { tab, page, size };
  return {
    queryKey: [...auctionKey(scope), "lobby", query],
    enabled: Boolean(scope.owner),
    queryFn: async ({ signal }) => {
      const { data, response } = await auctionClient(scope).GET("/api/v1/auctions", {
        params: { query },
        signal,
        cache: "no-store",
      });
      return withServerClock(data, response);
    },
  };
}

export function myAuctionOptions(
  scope: AuctionScope,
  { tab, page, size }: MyAuctionSearch,
): UseQueryOptions<Schemas["PageResultMyAuction"]> {
  const query = { tab, page, size };
  return {
    queryKey: [...auctionKey(scope), "mine", query],
    enabled: Boolean(scope.owner),
    queryFn: async ({ signal }) => {
      const { data } = await auctionClient(scope).GET("/api/v1/me/auctions", {
        params: { query },
        signal,
        cache: "no-store",
      });
      if (!data) throw new Error("未收到参拍记录。");
      return data;
    },
  };
}

export function detailOptions(
  scope: AuctionScope,
  auctionId: string,
): UseQueryOptions<TimedResult<Schemas["AuctionDetail"]>> {
  return {
    queryKey: [...auctionKey(scope), "detail", auctionId],
    enabled: Boolean(scope.owner),
    refetchInterval: (query) => (query.state.data?.data.session?.biddable ? 12_000 : false),
    refetchIntervalInBackground: false,
    queryFn: async ({ signal }) => {
      const { data, response } = await auctionClient(scope).GET("/api/v1/auctions/{auctionId}", {
        params: { path: { auctionId } },
        signal,
        cache: "no-store",
      });
      return withServerClock(data, response);
    },
  };
}
