import type { paths } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import {
  isActiveTransferStatus,
  TRANSFER_POLL_INTERVAL_MS,
  type TransferExportRequest,
  type TransferImportDataset,
  type TransferJob,
  type TransferJobPage,
  type TransferWriteStrategy,
  validateImportFile,
} from "../schemas/transfer";

export type TransferJobListQuery = NonNullable<
  paths["/api/v1/admin/data-transfer/jobs"]["get"]["parameters"]["query"]
>;

const transferKey = ["console", "admin", "data-transfer"] as const;
export const transferKeys = {
  all: transferKey,
  lists: [...transferKey, "jobs"] as const,
  jobs: (query: TransferJobListQuery) => [...transferKeys.lists, query] as const,
  job: (id: string) => [...transferKeys.all, "job", id] as const,
};

/**
 * 分页查询异步导入导出任务列表。
 *
 * 当前页含有进行中任务时定时刷新，进入终态或请求失败后停止，错误可由用户手动重试。
 */
export function transferJobsOptions(
  query: TransferJobListQuery,
  pollIntervalMs = TRANSFER_POLL_INTERVAL_MS,
): ReturnType<typeof queryOptions<TransferJobPage>> {
  return queryOptions<TransferJobPage>({
    queryKey: transferKeys.jobs(query),
    queryFn: async ({ signal }): Promise<TransferJobPage> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/data-transfer/jobs", {
        params: { query },
        cache: "no-store",
        signal,
      });
      if (!data) throw new Error("未收到任务列表，请刷新重试。");
      return data;
    },
    refetchInterval: (state) => {
      if (state.state.error) return false;
      const items = state.state.data?.items;
      return items?.some((item) => isActiveTransferStatus(item.status)) ? pollIntervalMs : false;
    },
  });
}

/**
 * 查询单个异步导入导出任务详情；未达终态时按需轮询进度与附件可用性。
 */
export function transferJobDetailOptions(
  id: string,
  pollIntervalMs = TRANSFER_POLL_INTERVAL_MS,
): ReturnType<typeof queryOptions<TransferJob>> {
  return queryOptions<TransferJob>({
    queryKey: transferKeys.job(id),
    queryFn: async ({ signal }): Promise<TransferJob> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/data-transfer/jobs/{id}", {
        params: { path: { id } },
        cache: "no-store",
        signal,
      });
      if (!data) throw new Error("未读取到任务详情，请稍后重试。");
      return data;
    },
    refetchInterval: (state) => {
      if (state.state.error) return false;
      return isActiveTransferStatus(state.state.data?.status) ? pollIntervalMs : false;
    },
  });
}

/** 提交异步大数据导出任务（自动携带会话 Cookie 与 SPA CSRF，物理屏蔽 X-City-Code）。 */
export async function submitTransferExport(
  body: TransferExportRequest,
  signal: AbortSignal,
): Promise<TransferJob> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/data-transfer/jobs/exports", {
    body,
    signal,
  });
  if (!data) throw new Error("未收到新建导出任务的回执，请刷新任务中心确认。");
  return data;
}

/**
 * 上传表格或车库清单与资料包，按数据集隔离可用参数。
 *
 * 契约说明：
 * - 通过 `adminClient.fetch.POST` 发送 `multipart/form-data`，自动完成 SPA CSRF 校验与会话鉴权；
 * - OpenAPI 二进制字段在类型层为 `string`，通过 `bodySerializer` 写入真实 `FormData` 文件流。
 */
export async function submitTransferImport(params: {
  dataset: TransferImportDataset;
  file: File;
  writeStrategy?: TransferWriteStrategy;
  bundleOptions?: Omit<
    NonNullable<
      paths["/api/v1/admin/data-transfer/jobs/imports/{dataset}"]["post"]["parameters"]["query"]
    >,
    "writeStrategy"
  >;
  signal?: AbortSignal;
}): Promise<TransferJob> {
  const fileError = validateImportFile(params.file, params.dataset);
  if (fileError) throw new Error(fileError);

  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/data-transfer/jobs/imports/{dataset}",
    {
      params: {
        path: { dataset: params.dataset },
        ...(params.dataset === "catalog-bundle"
          ? { query: params.bundleOptions ?? {} }
          : params.writeStrategy
            ? { query: { writeStrategy: params.writeStrategy } }
            : {}),
      },
      body: { file: params.file.name },
      ...(params.signal ? { signal: params.signal } : {}),
      bodySerializer: () => {
        const formData = new FormData();
        formData.set("file", params.file);
        return formData;
      },
    },
  );
  if (!data) throw new Error("未收到新建导入任务的回执，请刷新任务中心确认。");
  return data;
}

/**
 * 按乐观锁版本号取消排队中或运行中的任务。
 * 遇到 409 CONFLICT 时交由调用方提示并刷新最新任务状态，禁止静默覆盖。
 */
export async function cancelTransferJob(
  id: string,
  expectedVersion: number,
  signal: AbortSignal,
): Promise<TransferJob> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/data-transfer/jobs/{id}/cancel", {
    params: { path: { id } },
    body: { expectedVersion },
    signal,
  });
  if (!data) throw new Error("未收到取消任务的确认结果，请刷新列表确认状态。");
  return data;
}
