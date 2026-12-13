import type { paths } from "@student-union/api-client";
import { z } from "zod";
import { adminClient } from "../../../lib/clients";
import {
  TRANSFER_IMPORT_DATASET_META,
  TRANSFER_IMPORT_DATASETS,
  type TransferJob,
} from "../schemas/transfer";

/** 异步任务附件类型：`result` 为导出成品，`errors` 为导入逐行错误回执 Excel。 */
export type TransferArtifactKind = "result" | "errors";

const jobIdSchema = z.guid();
const importDataset = z.enum(TRANSFER_IMPORT_DATASETS);
const templatePath = "/api/v1/admin/data-transfer/templates/{dataset}" satisfies keyof paths;

function sameOriginDownloadUrl(pathname: string): string {
  const origin = globalThis.location.origin;
  const url = new URL(pathname, origin);
  if (url.origin !== origin || url.pathname !== pathname) {
    throw new Error("下载地址超出同源管理 API 安全范围。");
  }
  return url.toString();
}

/**
 * 构造并校验同源异步任务附件下载地址。
 * 仅允许指向当前同源 `/api/v1/admin/data-transfer/jobs/{id}/(result|errors)`。
 */
export function buildTransferDownloadUrl(jobId: string, kind: TransferArtifactKind): string {
  if (!jobIdSchema.safeParse(jobId).success) {
    throw new Error("无效的任务编号，无法发起下载。");
  }
  return sameOriginDownloadUrl(`/api/v1/admin/data-transfer/jobs/${jobId}/${kind}`);
}

/** 仅允许下载服务端已提供模板的数据集，路径和建议文件名均来自本地白名单。 */
export function downloadTransferTemplate(dataset: string): void {
  const parsed = importDataset.safeParse(dataset);
  if (!parsed.success) throw new Error("不支持的导入数据集。");
  const { templateFilename } = TRANSFER_IMPORT_DATASET_META[parsed.data];
  if (!templateFilename) throw new Error("该数据集没有标准模板。");
  const url = sameOriginDownloadUrl(templatePath.replace("{dataset}", parsed.data));
  triggerNativeStreamingDownload(url, templateFilename);
}

function suggestedArtifactFilename(job: TransferJob, kind: TransferArtifactKind): string {
  const dataset = (job.dataset ?? "transfer").replace(/[^a-zA-Z0-9._-]+/g, "-");
  if (kind === "errors") {
    return `${dataset}-errors.xlsx`;
  }
  const ext = job.format === "XLSX" ? "xlsx" : "csv";
  return `${dataset}.${ext}`;
}

function triggerNativeStreamingDownload(url: string, suggestedFilename: string): void {
  // 大附件由浏览器携带同源会话直接下载，避免在页面内存中构造整份 Blob。
  const link = document.createElement("a");
  link.href = url;
  link.download = suggestedFilename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
  }
}

/**
 * 先校验任务元数据与附件可用性，再触发安全同源浏览器原生流式下载。
 *
 * 契约说明：
 * - 预检阶段仅请求轻量 JSON 元数据 `GET /api/v1/admin/data-transfer/jobs/{id}`（经 `adminClient`），
 *   绝不把附件二进制读入 `Blob` 内存；
 * - 若会话失效（401/403）、任务不存在（404）或附件已超出保留期，直接抛出 `ApiProblemError` 或业务错误，
 *   避免浏览器原生跳转展示原始 `application/problem+json` 报文。
 */
export async function downloadTransferArtifact(params: {
  job: TransferJob;
  kind: TransferArtifactKind;
  signal?: AbortSignal;
}): Promise<{ url: string; filename: string; latestJob: TransferJob }> {
  const jobId = params.job.id;
  if (!jobId) {
    throw new Error("缺少任务编号，无法下载附件。");
  }

  const downloadUrl = buildTransferDownloadUrl(jobId, params.kind);
  const { data: latestJob } = await adminClient.fetch.GET("/api/v1/admin/data-transfer/jobs/{id}", {
    params: { path: { id: jobId } },
    cache: "no-store",
    ...(params.signal ? { signal: params.signal } : {}),
  });

  if (!latestJob) {
    throw new Error("未查询到任务信息，请刷新后重试。");
  }

  const available =
    params.kind === "result" ? latestJob.resultAvailable : latestJob.errorsAvailable;
  if (!available) {
    throw new Error(
      params.kind === "result"
        ? "导出成品已过期或暂不可下载，请重新发起异步导出任务。"
        : "当前任务没有可下载的错误明细回执。",
    );
  }

  const filename = suggestedArtifactFilename(latestJob, params.kind);
  params.signal?.throwIfAborted();
  triggerNativeStreamingDownload(downloadUrl, filename);
  return { url: downloadUrl, filename, latestJob };
}
