import { type components, createWebClient } from "@student-union/api-client";
import { queryOptions, type UseQueryOptions } from "@tanstack/react-query";

import { currentCityCode } from "../../../lib/city";

type FavoritePage = components["schemas"]["PageResultPublishedListingCardSummary"];

export function favoriteListOptions(
  owner: string | undefined,
  page: number,
  size: number,
): UseQueryOptions<FavoritePage> {
  return queryOptions<FavoritePage>({
    queryKey: ["me", owner, "favorites", "list", page, size],
    enabled: Boolean(owner),
    queryFn: async ({ signal }): Promise<FavoritePage> => {
      const { data } = await createWebClient({ getCityCode: currentCityCode }).fetch.GET(
        "/api/v1/me/favorites",
        {
          params: { query: { page, size } },
          signal,
          cache: "no-store",
        },
      );
      if (!data) throw new Error("服务未返回收藏列表。");
      return data;
    },
  });
}

export function favoriteStatusOptions(
  owner: string | undefined,
  city: string | undefined,
  ids: readonly (string | undefined)[],
): UseQueryOptions<string[]> {
  const listingIds = [...new Set(ids.filter((id): id is string => Boolean(id)))].sort();
  return queryOptions<string[]>({
    queryKey: ["me", owner, "favorites", "status", city ?? null, listingIds],
    enabled: Boolean(owner && listingIds.length),
    queryFn: async ({ signal }): Promise<string[]> => {
      const client = createWebClient({ getCityCode: () => city }).fetch;
      const result: string[] = [];
      for (let i = 0; i < listingIds.length; i += 100) {
        const { data } = await client.GET("/api/v1/me/favorites/status", {
          params: { query: { listingIds: listingIds.slice(i, i + 100) } },
          signal,
          cache: "no-store",
        });
        if (!data) throw new Error("服务未返回收藏状态。");
        result.push(...data);
      }
      return result;
    },
  });
}
