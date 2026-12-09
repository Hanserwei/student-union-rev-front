import type { components } from "@student-union/api-client";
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

/** 在当前工作城市下批量驳回待审核报告（通过 `reviewClient` 绑定 `X-City-Code` 请求头）。 */
export async function batchRejectReports(
  city: string,
  rows: readonly components["schemas"]["ReviewQueueItem"][],
  reason: string,
): Promise<components["schemas"]["BatchOperationResult"]> {
  const items: components["schemas"]["VersionedTargetUUID"][] = [];
  for (const row of rows) {
    if (row.reportId) items.push({ id: row.reportId, expectedVersion: row.version });
  }
  if (items.length === 0) throw new Error("未找到可驳回的报告编号，请刷新队列。");
  return reviewData(
    await reviewClient(city).fetch.POST("/api/v1/review/reports/batch-reject", {
      body: { items, reason },
    }),
  );
}
