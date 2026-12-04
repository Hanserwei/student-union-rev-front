import { queryOptions } from "@tanstack/react-query";
import type { ListingQueueSearch } from "../schemas/queue";
import { reviewClient, reviewData } from "./review-client";

export function listingQueue(city: string, search: ListingQueueSearch) {
  const { page, size, complianceStatus, publishStatus, q } = search;
  const query = {
    page,
    size,
    complianceStatus,
    ...(publishStatus && { publishStatus }),
    ...(q && { q }),
  };
  return queryOptions({
    queryKey: ["console", "review", city, "listings", "queue", query],
    queryFn: async ({ signal }) =>
      reviewData(
        await reviewClient(city).fetch.GET("/api/v1/review/listings", {
          params: { query },
          signal,
        }),
      ),
  });
}
export function listingStats(city: string) {
  return queryOptions({
    queryKey: ["console", "review", city, "listings", "stats"],
    queryFn: async ({ signal }) =>
      reviewData(await reviewClient(city).fetch.GET("/api/v1/review/listings/stats", { signal })),
  });
}
export function listingDetail(city: string, listingId: string) {
  return queryOptions({
    queryKey: ["console", "review", city, "listings", "detail", listingId],
    queryFn: async ({ signal }) =>
      reviewData(
        await reviewClient(city).fetch.GET("/api/v1/review/listings/{listingId}", {
          params: { path: { listingId } },
          signal,
        }),
      ),
  });
}
