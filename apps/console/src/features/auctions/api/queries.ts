import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import { type DisplayTotals, readExactTotals } from "../../../lib/exact-totals";
import type { AuctionSearch, QualificationSearch } from "../schemas/search";

export type AuctionDetail = DisplayTotals<
  components["schemas"]["AdminAuctionDetail"],
  "heldPointsTotal"
>;

function responseClockOffset(response: Response): number {
  // 以服务端响应时钟核对实际截止，设备时间漂移不应提前开放交割。
  const serverTime = Date.parse(response.headers.get("Date") ?? "");
  return Number.isFinite(serverTime) ? serverTime - Date.now() : 0;
}
export const auctionKey = ["console", "admin", "auctions"] as const;
export const auctionStatsOptions = queryOptions({
  queryKey: [...auctionKey, "stats"],
  queryFn: async ({ signal }) => {
    const { data } = await adminClient.fetch.GET("/api/v1/admin/auctions/stats", {
      signal,
      parseAs: "text",
    });
    return readExactTotals("AdminAuctionStats", data, "totalHeldPoints");
  },
});
export function auctionsOptions({ status, from, to, page, size }: AuctionSearch) {
  const filters = { status: status ?? null, from: from ?? null, to: to ?? null, page, size };
  return queryOptions({
    queryKey: [...auctionKey, "list", filters],
    queryFn: async ({ signal }) => {
      const { data, response } = await adminClient.fetch.GET("/api/v1/admin/auctions", {
        signal,
        params: { query: filters },
      });
      return { ...data, serverOffset: responseClockOffset(response) };
    },
  });
}
export function qualificationOptions({
  q,
  userId,
  auctionId,
  qualificationCode,
  page,
  size,
}: QualificationSearch) {
  const filters = {
    q: q ?? null,
    userId: userId ?? null,
    auctionId: auctionId ?? null,
    qualificationCode: qualificationCode ?? null,
    page,
    size,
  };
  return queryOptions({
    queryKey: [...auctionKey, "qualifications", filters],
    queryFn: async ({ signal }) =>
      (
        await adminClient.fetch.GET("/api/v1/admin/auctions/qualifications", {
          signal,
          params: { query: filters },
        })
      ).data ?? {},
  });
}
export function auctionDetailOptions(auctionId: string) {
  return queryOptions({
    queryKey: [...auctionKey, "detail", auctionId],
    queryFn: async ({ signal }) => {
      const { data, response } = await adminClient.fetch.GET("/api/v1/admin/auctions/{auctionId}", {
        parseAs: "text",
        signal,
        params: { path: { auctionId } },
      });
      return {
        ...readExactTotals("AdminAuctionDetail", data, "heldPointsTotal"),
        serverOffset: responseClockOffset(response),
      };
    },
  });
}
export function bidsOptions(auctionId: string, page: number, size: number) {
  return queryOptions({
    queryKey: [...auctionKey, "bids", auctionId, page, size],
    queryFn: async ({ signal }) =>
      (
        await adminClient.fetch.GET("/api/v1/admin/auctions/{auctionId}/bids", {
          signal,
          params: { path: { auctionId }, query: { page, size } },
        })
      ).data ?? {},
  });
}
export function holdsOptions(auctionId: string, page: number, size: number) {
  return queryOptions({
    queryKey: [...auctionKey, "holds", auctionId, page, size],
    queryFn: async ({ signal }) =>
      (
        await adminClient.fetch.GET("/api/v1/admin/auctions/{auctionId}/holds", {
          signal,
          params: { path: { auctionId }, query: { page, size } },
        })
      ).data ?? {},
  });
}
