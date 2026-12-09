import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import type { EventSearch } from "../schemas/search";

type S = components["schemas"];
export type EventRecord = S["PublicationMetadata"];
export const eventKey = ["console", "admin", "system", "events"] as const;
export const eventStatsOptions = queryOptions({
  queryKey: [...eventKey, "stats"],
  queryFn: async ({ signal }): Promise<S["PublicationStats"]> => {
    const { data } = await adminClient.fetch.GET("/api/v1/admin/system/events/stats", { signal });
    if (!data) throw new Error("未收到事件统计。");
    return data;
  },
});
export function publicationOptions(
  search: EventSearch,
): ReturnType<typeof queryOptions<S["PageResultPublicationMetadata"]>> {
  const query = {
    status: search.status ?? null,
    eventType: search.eventType ?? null,
    listenerId: search.listenerId ?? null,
    page: search.page ?? 0,
    size: search.size ?? 20,
  };
  return queryOptions<S["PageResultPublicationMetadata"]>({
    queryKey: [...eventKey, "incomplete", query],
    queryFn: async ({ signal }): Promise<S["PageResultPublicationMetadata"]> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/system/events/incomplete", {
        signal,
        params: { query },
      });
      if (!data) throw new Error("未收到未完成投递记录。");
      return data;
    },
  });
}
export async function resubmitEvent(publicationId: string, reason: string): Promise<void> {
  await adminClient.fetch.POST("/api/v1/admin/system/events/{publicationId}/resubmit", {
    params: { path: { publicationId } },
    body: { reason },
  });
}

/**
 * 批量精准重投勾选的未完成事件投递记录。
 * 单次最多提交 100 项，后端按请求顺序返回每项提交结果（含冲突或失败项时仍返回 200）。
 */
export async function batchResubmitEvents(
  publicationIds: readonly string[],
  reason: string,
): Promise<S["BatchOperationResult"]> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/system/events/batch-resubmit", {
    body: { reason, publicationIds: [...publicationIds] },
  });
  if (!data) throw new Error("未收到批量重投回执，请刷新列表后核对。");
  return data;
}
export async function resubmitFailed(
  body: S["FailedResubmissionRequest"],
): Promise<S["FailedResubmissionResult"]> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/system/events/resubmit-failed", {
    body,
  });
  if (!data) throw new Error("未收到批量重投回执，请核对最新统计。");
  return data;
}
