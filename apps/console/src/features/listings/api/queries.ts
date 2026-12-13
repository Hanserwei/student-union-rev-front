import type { paths } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { catalogKeys } from "../../../lib/catalog-keys";
import { adminClient } from "../../../lib/clients";

type Filters = NonNullable<paths["/api/v1/admin/listings"]["get"]["parameters"]["query"]>;
export const listingKey = catalogKeys.listings;
export function listingOptions(filters: Filters) {
  return queryOptions({
    queryKey: [...listingKey, "queue", filters],
    queryFn: async ({ signal }) =>
      (
        await adminClient.fetch.GET("/api/v1/admin/listings", {
          params: { query: filters },
          signal,
        })
      ).data ?? {},
  });
}
export function listingStatsOptions(cityCode: string) {
  return queryOptions({
    queryKey: [...listingKey, "stats", cityCode],
    queryFn: async ({ signal }) =>
      (
        await adminClient.fetch.GET("/api/v1/admin/listings/stats", {
          params: { query: { cityCode: cityCode || null } },
          signal,
        })
      ).data ?? null,
  });
}
export function listingDetailOptions(listingId: string, cityCode: string) {
  return queryOptions({
    queryKey: [...listingKey, "detail", listingId, cityCode],
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/listings/{listingId}", {
        params: { path: { listingId }, query: { cityCode: cityCode || null } },
        signal,
      });
      if (!data) throw new Error("无法读取档案资料。");
      return { ...data, id: listingId };
    },
  });
}
