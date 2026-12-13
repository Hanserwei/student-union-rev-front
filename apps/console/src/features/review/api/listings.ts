import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import type { ListingQueueSearch } from "../schemas/queue";
import { reviewClient, reviewData } from "./review-client";

export type ListingQueueRow = components["schemas"]["AdminListingRow"];
export type BatchVerification = Omit<
  components["schemas"]["ListingBatchVerificationRequest"],
  "items"
>;

function reviewTargets(
  rows: readonly ListingQueueRow[],
): components["schemas"]["VersionedTargetUUID"][] {
  if (!rows.length || rows.length > 100) throw new Error("请在当前页选择 1 至 100 条档案。");
  // 只能提交审核员打开弹窗时核对的版本，后台刷新不能替换本次决定的目标。
  return rows.map(({ id, version }) => {
    if (!id) throw new Error("所选档案缺少编号，请刷新队列后重选。");
    return { id, expectedVersion: version };
  });
}

/** 在审核城市内逐条核验，合规确认不会触发发布。 */
export async function batchVerifyListings(
  city: string,
  rows: readonly ListingQueueRow[],
  payload: BatchVerification,
): Promise<components["schemas"]["BatchOperationResult"]> {
  return reviewData(
    await reviewClient(city).fetch.POST("/api/v1/review/listings/batch-verify", {
      body: { ...payload, items: reviewTargets(rows) },
    }),
  );
}

/** 批量撤销会同步下架档案，并将统一理由写入每条审核记录。 */
export async function batchRevokeListings(
  city: string,
  rows: readonly ListingQueueRow[],
  reason: string,
): Promise<components["schemas"]["BatchOperationResult"]> {
  return reviewData(
    await reviewClient(city).fetch.POST("/api/v1/review/listings/batch-revoke", {
      body: { items: reviewTargets(rows), reason },
    }),
  );
}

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
