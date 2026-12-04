import { queryOptions } from "@tanstack/react-query";
import type { ReportQueueSearch } from "../schemas/queue";
import { reviewClient, reviewData } from "./review-client";

export function reportQueue(city: string, search: ReportQueueSearch) {
  const { page, size, reviewStatus, complianceStatus, listingId, hasEvidence, pinned } = search;
  const query = {
    page,
    size,
    reviewStatus,
    ...(complianceStatus && { complianceStatus }),
    ...(listingId && { listingId }),
    ...(hasEvidence !== undefined && { hasEvidence }),
    ...(pinned !== undefined && { pinned }),
  };
  return queryOptions({
    queryKey: ["console", "review", city, "reports", "queue", query],
    queryFn: async ({ signal }) =>
      reviewData(
        await reviewClient(city).fetch.GET("/api/v1/review/reports", { params: { query }, signal }),
      ),
  });
}
export function reportStats(city: string) {
  return queryOptions({
    queryKey: ["console", "review", city, "reports", "stats"],
    queryFn: async ({ signal }) =>
      reviewData(await reviewClient(city).fetch.GET("/api/v1/review/reports/stats", { signal })),
  });
}
export function reportDetail(city: string, id: string) {
  return queryOptions({
    queryKey: ["console", "review", city, "reports", "detail", id],
    queryFn: async ({ signal }) =>
      reviewData(
        await reviewClient(city).fetch.GET("/api/v1/review/reports/{id}", {
          params: { path: { id } },
          signal,
        }),
      ),
  });
}
export function reportEvents(city: string, id: string) {
  return queryOptions({
    queryKey: ["console", "review", city, "reports", "events", id],
    queryFn: async ({ signal }) =>
      reviewData(
        await reviewClient(city).fetch.GET("/api/v1/review/reports/{id}/events", {
          params: { path: { id } },
          signal,
        }),
      ),
  });
}
