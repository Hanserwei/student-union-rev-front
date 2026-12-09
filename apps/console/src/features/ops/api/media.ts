import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import type { MediaSearch } from "../schemas/search";

type S = components["schemas"];
export type MediaJob = S["MediaJobSummary"];
export type AccessEntry = S["EvidenceAccessEntry"];
export const mediaKey = ["console", "admin", "media"] as const;
export function mediaStatsOptions(
  cityCode?: string,
): ReturnType<typeof queryOptions<S["MediaOpsStats"]>> {
  return queryOptions<S["MediaOpsStats"]>({
    queryKey: [...mediaKey, "stats", cityCode || null],
    queryFn: async ({ signal }): Promise<S["MediaOpsStats"]> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/media/stats", {
        signal,
        params: { query: { cityCode: cityCode || null } },
      });
      if (!data) throw new Error("未收到凭证运维统计。");
      return data;
    },
  });
}
export function jobOptions(
  search: MediaSearch,
): ReturnType<typeof queryOptions<S["PageResultMediaJobSummary"]>> {
  const query = {
    status: search.status ?? null,
    cityCode: search.cityCode ?? null,
    assetId: search.assetId ?? null,
    page: search.page ?? 0,
    size: search.size ?? 20,
  };
  return queryOptions<S["PageResultMediaJobSummary"]>({
    queryKey: [...mediaKey, "jobs", query],
    queryFn: async ({ signal }): Promise<S["PageResultMediaJobSummary"]> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/media/jobs", {
        signal,
        params: { query },
        cache: "no-store",
      });
      if (!data) throw new Error("未收到处理任务。");
      return data;
    },
  });
}
export function accessOptions(
  search: MediaSearch,
): ReturnType<typeof queryOptions<S["PageResultEvidenceAccessEntry"]>> {
  const query = {
    cityCode: search.cityCode ?? null,
    assetId: search.assetId ?? null,
    reportId: search.reportId ?? null,
    actorUserId: search.actorUserId ?? null,
    action: search.action ?? null,
    granted: search.granted ?? null,
    from: search.from ?? null,
    to: search.to ?? null,
    page: search.page ?? 0,
    size: search.size ?? 20,
  };
  return queryOptions<S["PageResultEvidenceAccessEntry"]>({
    queryKey: [...mediaKey, "audit-logs", query],
    queryFn: async ({ signal }): Promise<S["PageResultEvidenceAccessEntry"]> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/media/audit-logs", {
        signal,
        params: { query },
        cache: "no-store",
      });
      if (!data) throw new Error("未收到凭证访问审计记录。");
      return data;
    },
  });
}
export async function retryJob(jobId: string, reason: string): Promise<void> {
  await adminClient.fetch.POST("/api/v1/admin/media/jobs/{jobId}/retry", {
    params: { path: { jobId } },
    body: { reason },
  });
}

/**
 * 批量重试勾选的失败私有凭证处理任务。
 * 单次最多提交 100 项，后端按请求顺序返回每项提交结果（含部分失败时仍返回 200）。
 */
export async function batchRetryJobs(
  jobIds: readonly string[],
  reason: string,
): Promise<S["BatchOperationResult"]> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/media/jobs/batch-retry", {
    body: { reason, jobIds: [...jobIds] },
  });
  if (!data) throw new Error("未收到批量重试回执，请刷新任务列表后核对。");
  return data;
}
export async function purgeAssets(
  body: S["EvidencePurgeRequest"],
): Promise<S["EvidencePurgeResult"]> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/media/maintenance/purge-expired", {
    body,
  });
  if (!data) throw new Error("未收到销毁回执，请核对最新统计。");
  return data;
}
