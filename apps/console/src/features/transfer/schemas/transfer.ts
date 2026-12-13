import type { components } from "@student-union/api-client";
import { z } from "zod";
import { limitCatalogPage } from "../../../lib/catalog-search";
import { utcInput } from "../../../lib/utc-input";

export type TransferJob = components["schemas"]["TransferJobView"];
export type TransferJobPage = components["schemas"]["PageResultTransferJobView"];
export type TransferStatus = NonNullable<TransferJob["status"]>;
export type TransferDirection = NonNullable<TransferJob["direction"]>;
export type TransferFormat = NonNullable<TransferJob["format"]>;
export type TransferExportRequest = components["schemas"]["TransferExportRequest"];
export type TransferExportFormat = NonNullable<TransferExportRequest["format"]>;
export type TransferReadStrategy = NonNullable<TransferExportRequest["readStrategy"]>;
export type TransferWriteStrategy = NonNullable<
  components["schemas"]["TransferParameters"]["writeStrategy"]
>;

/** 后端注册的异步大数据导出数据集。 */
export const TRANSFER_EXPORT_DATASETS = ["audit-logs", "users"] as const;
export type TransferExportDataset = (typeof TRANSFER_EXPORT_DATASETS)[number];

/** 后端注册的异步大文件导入数据集。 */
export const TRANSFER_IMPORT_DATASETS = ["speech-samples", "catalog-bundle"] as const;
export type TransferImportDataset = (typeof TRANSFER_IMPORT_DATASETS)[number];

/** 数据集中文展示名映射。未知数据集回退原始标识以兼容后续后端扩展。 */
export const TRANSFER_DATASET_LABELS: Readonly<Record<string, string>> = {
  "audit-logs": "操作审计日志",
  users: "会员治理摘要",
  "speech-samples": "Telegram 发言采样",
  "catalog-bundle": "车库档案资料包",
};

export const TRANSFER_DIRECTION_LABELS: Readonly<Record<TransferDirection, string>> = {
  EXPORT: "异步导出",
  IMPORT: "异步导入",
};

export const TRANSFER_FORMAT_LABELS: Readonly<Record<TransferFormat, string>> = {
  CSV: "CSV",
  XLSX: "Excel (.xlsx)",
  JSON: "JSON 清单",
  ZIP: "ZIP 资料包",
};

export const TRANSFER_STATUS_META: Readonly<
  Record<
    TransferStatus,
    { label: string; color: "default" | "processing" | "success" | "error" | "warning" }
  >
> = {
  PENDING: { label: "排队中", color: "default" },
  RUNNING: { label: "执行中", color: "processing" },
  SUCCEEDED: { label: "已完成", color: "success" },
  FAILED: { label: "已失败", color: "error" },
  CANCELLED: { label: "已取消", color: "warning" },
};

export const TRANSFER_READ_STRATEGY_OPTIONS: readonly {
  value: TransferReadStrategy;
  label: string;
}[] = [
  { value: "KEYSET", label: "Keyset 分页（推荐，大表稳态）" },
  { value: "CURSOR", label: "数据库游标（单事务流式）" },
];

export const TRANSFER_WRITE_STRATEGY_OPTIONS: readonly {
  value: TransferWriteStrategy;
  label: string;
}[] = [
  { value: "JDBC_BATCH", label: "JDBC 批写（默认）" },
  { value: "PG_UNNEST", label: "PostgreSQL UNNEST 数组批写" },
];

/** 默认按需轮询间隔（仅在存在 PENDING/RUNNING 任务时激活）。 */
export const TRANSFER_POLL_INTERVAL_MS = 3_000;

const MIB = 1024 * 1024;
/** 与后端 `app.transfer.max-upload-size` 默认 512MB 上限对齐。 */
export const MAX_TRANSFER_IMPORT_BYTES = 512 * MIB;

export function transferDatasetLabel(dataset?: string): string {
  if (!dataset) return "未知数据集";
  return TRANSFER_DATASET_LABELS[dataset] ?? dataset;
}

export function isActiveTransferStatus(status?: TransferStatus): boolean {
  return status === "PENDING" || status === "RUNNING";
}

export function formatTransferBytes(bytes?: number | null): string {
  if (bytes === undefined || bytes === null || bytes < 0) return "—";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"] as const;
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  const unit = units[index] ?? "B";
  return index === 0 ? `${Math.round(value)} ${unit}` : `${value.toFixed(1)} ${unit}`;
}

export function formatTransferDuration(durationMs?: number | null): string {
  if (durationMs === undefined || durationMs === null || durationMs < 0) return "—";
  if (durationMs < 1_000) return `${durationMs} ms`;
  const seconds = durationMs / 1_000;
  if (seconds < 60) return `${seconds.toFixed(1)} 秒`;
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainSeconds = totalSeconds % 60;
  return remainSeconds > 0 ? `${minutes} 分 ${remainSeconds} 秒` : `${minutes} 分`;
}

/**
 * 客户端预检异步导入文件体积与扩展名，避免明显不合规文件占用上传带宽。
 * 最终格式与表头合法性仍以服务端校验为准。
 */
export function validateImportFile(
  file: File,
  dataset: TransferImportDataset = "speech-samples",
): string | undefined {
  if (file.size <= 0) return "导入文件不能为空，请重新选择。";
  const lowerName = file.name.toLowerCase();
  if (dataset === "catalog-bundle") {
    if (!lowerName.endsWith(".json") && !lowerName.endsWith(".zip")) {
      return "车库资料包仅支持 .zip 或 .json 格式。";
    }
  } else if (!lowerName.endsWith(".csv") && !lowerName.endsWith(".xlsx")) {
    return "导入文件仅支持 .xlsx 或 .csv 格式。";
  }
  if (file.size > MAX_TRANSFER_IMPORT_BYTES) {
    return "导入文件不能超过 512 MB。";
  }
  return undefined;
}

/** 文件级预检只给出可导入行数，不能将通过预检的行展示为已入库。 */
export function isBundlePreview(job: TransferJob): boolean {
  return job.dataset === "catalog-bundle" && job.params?.options?.dryRun === "true";
}

const transferStatusEnum = z.enum(["PENDING", "RUNNING", "SUCCEEDED", "FAILED", "CANCELLED"]);

/** 任务中心独立页面的 URL 查询参数契约。 */
export const transferSearch = z
  .object({
    tab: z.enum(["jobs", "import", "export"]).optional().catch(undefined),
    status: transferStatusEnum.optional().catch(undefined),
    mine: z.boolean().optional().catch(undefined),
    page: z.coerce.number().int().min(0).default(0).catch(0),
    size: z.coerce.number().int().min(1).max(100).default(20).catch(20),
  })
  .transform(limitCatalogPage);

export type TransferSearch = z.infer<typeof transferSearch>;
export type TransferDrawerTab = NonNullable<TransferSearch["tab"]>;

/** 新建异步大数据导出表单校验（UTC 边界 `[from, to)`）。 */
export const asyncExportFormSchema = z
  .object({
    dataset: z.enum(TRANSFER_EXPORT_DATASETS),
    format: z.enum(["CSV", "XLSX"]),
    readStrategy: z.enum(["KEYSET", "CURSOR"]),
    from: z.union([z.literal(""), utcInput]),
    to: z.union([z.literal(""), utcInput]),
  })
  .superRefine((value, ctx) => {
    if (Date.parse(`${value.from}Z`) > Date.parse(`${value.to}Z`)) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "截止时间不能早于起始时间",
      });
    }
  });

export type AsyncExportFormValues = z.infer<typeof asyncExportFormSchema>;
