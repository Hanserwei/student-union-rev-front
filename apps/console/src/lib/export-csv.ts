import type { paths } from "@student-union/api-client";
import { formatUtc } from "@student-union/domain";
import { adminClient } from "./clients";

/** 管理端支持快速导出的 7 个只读台账端点。 */
export type AdminCsvExportPath =
  | "/api/v1/admin/audit-logs/export"
  | "/api/v1/admin/media/audit-logs/export"
  | "/api/v1/admin/referrals/export"
  | "/api/v1/admin/auctions/qualifications/export"
  | "/api/v1/admin/incentives/rankings/{statDate}/export"
  | "/api/v1/admin/users/export"
  | "/api/v1/admin/listings/export";

/** 快速导出支持的文件格式（与 OpenAPI 查询参数 `format` 对齐）。 */
export type QuickExportFormat = NonNullable<
  NonNullable<ExportGetParameters<AdminCsvExportPath>["query"]>["format"]
>;

const CSV_MEDIA_TYPE = "text/csv";
const XLSX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

type ExportGetParameters<P extends AdminCsvExportPath> = paths[P]["get"]["parameters"];

type ExportRequestForPath<P extends AdminCsvExportPath> = {
  /** OpenAPI 中声明的管理端导出端点路径。 */
  path: P;
  /** 透传给导出接口的筛选查询参数（与当前列表 URL 筛选条件保持一致，含可选 `format`）。 */
  query?: ExportGetParameters<P>["query"];
  /** 响应未携带有效 `Content-Disposition` 文件名时的回退文件名。 */
  fallbackFilename: string;
  /** 可选的取消信号，用于组件卸载时中止在途下载。 */
  signal?: AbortSignal;
} & (ExportGetParameters<P>["path"] extends Record<string, string>
  ? {
      /** 路径参数（如发言日榜导出所需的 UTC 统计日 `statDate`）。 */
      pathParams: ExportGetParameters<P>["path"];
    }
  : { pathParams?: undefined });

/** 按 OpenAPI 契约强类型约束的管理端快速导出请求入参。 */
export type AdminCsvExportRequest = {
  [P in AdminCsvExportPath]: ExportRequestForPath<P>;
}[AdminCsvExportPath];

/** 快速导出成功后的结果摘要。 */
export interface CsvExportResult {
  /** 最终用于触发浏览器下载的文件名。 */
  filename: string;
  /** 导出文件的字节数。 */
  size: number;
  /** 实际导出的文件格式。 */
  format: QuickExportFormat;
}

/**
 * 生成带 UTC 日期后缀的默认导出文件名（如 `admin-audit-logs-2026-12-09.csv` 或 `.xlsx`）。
 */
export function defaultExportFilename(
  prefix: string,
  format: QuickExportFormat = "csv",
  now: Date | number = Date.now(),
): string {
  const cleanPrefix = prefix.replace(/\.(?:csv|xlsx)$/i, "").replace(/[^a-zA-Z0-9._-]+/g, "-");
  return `${cleanPrefix}-${formatUtc(now, "yyyy-MM-dd")}.${format}`;
}

/**
 * 生成带 UTC 日期后缀的默认 CSV 导出文件名（如 `admin-audit-logs-2026-12-09.csv`）。
 */
export function defaultCsvFilename(prefix: string, now: Date | number = Date.now()): string {
  return defaultExportFilename(prefix, "csv", now);
}

/** 将回退文件名的后缀对齐到目标导出格式。 */
export function resolveFallbackFilename(filename: string, format: QuickExportFormat): string {
  const stripped = filename.replace(/\.(?:csv|xlsx)$/i, "");
  return `${stripped}.${format}`;
}

function sanitizeFilename(raw: string): string | undefined {
  // 剥离路径分隔符与控制字符，避免响应头中的异常文件名影响浏览器落盘行为。
  const cleaned = raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/[\r\n\0]+/g, "")
    .replace(/^.*[/\\]/, "")
    .trim();
  return cleaned || undefined;
}

/**
 * 从 HTTP `Content-Disposition` 响应头提取下载文件名。
 * 优先解析 RFC 5987 `filename*`，缺失或无效时回退解析普通 `filename`。
 */
export function parseContentDispositionFilename(header: string | null): string | undefined {
  if (!header) return undefined;

  const extendedMatch = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;\s]+)/i.exec(header);
  if (extendedMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(extendedMatch[1]);
      const sanitized = sanitizeFilename(decoded);
      if (sanitized) return sanitized;
    } catch {
      // 百分号编码畸形时降级尝试普通 filename 字段。
    }
  }

  const quotedMatch = /filename\s*=\s*"([^"]+)"/i.exec(header);
  if (quotedMatch?.[1]) {
    return sanitizeFilename(quotedMatch[1]);
  }

  const bareMatch = /filename\s*=\s*([^;\s]+)/i.exec(header);
  if (bareMatch?.[1]) {
    return sanitizeFilename(bareMatch[1]);
  }

  return undefined;
}

function normalizeQuery<T extends Record<string, unknown>>(query?: T): T {
  const cleaned: Record<string, unknown> = {};
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        cleaned[key] = value;
      }
    }
  }
  return cleaned as T;
}

async function fetchCsvResponse(
  request: AdminCsvExportRequest,
  format: QuickExportFormat,
): Promise<{ data?: unknown; response: Response }> {
  // Why: 导出台账包含受鉴权管理数据，统一设置 cache: "no-store" 与 credentials: "include"，
  // 且走 adminClient 物理屏蔽 X-City-Code，禁止将导出响应写入浏览器 HTTP 缓存。
  const common = {
    cache: "no-store",
    credentials: "include",
    parseAs: "blob",
    ...(request.signal ? { signal: request.signal } : {}),
  } as const;

  switch (request.path) {
    case "/api/v1/admin/audit-logs/export":
      return adminClient.fetch.GET(request.path, {
        ...common,
        params: { query: { ...normalizeQuery(request.query), format } },
      });
    case "/api/v1/admin/media/audit-logs/export":
      return adminClient.fetch.GET(request.path, {
        ...common,
        params: { query: { ...normalizeQuery(request.query), format } },
      });
    case "/api/v1/admin/referrals/export":
      return adminClient.fetch.GET(request.path, {
        ...common,
        params: { query: { ...normalizeQuery(request.query), format } },
      });
    case "/api/v1/admin/auctions/qualifications/export":
      return adminClient.fetch.GET(request.path, {
        ...common,
        params: { query: { ...normalizeQuery(request.query), format } },
      });
    case "/api/v1/admin/incentives/rankings/{statDate}/export":
      return adminClient.fetch.GET(request.path, {
        ...common,
        params: {
          path: request.pathParams,
          query: { ...normalizeQuery(request.query), format },
        },
      });
    case "/api/v1/admin/users/export":
      return adminClient.fetch.GET(request.path, {
        ...common,
        params: { query: { ...normalizeQuery(request.query), format } },
      });
    case "/api/v1/admin/listings/export":
      return adminClient.fetch.GET(request.path, {
        ...common,
        params: { query: { ...normalizeQuery(request.query), format } },
      });
  }
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  // Why: 导出文件仅通过临时 Blob URL 移交浏览器下载，触发后立即清理 DOM 并调用
  // URL.revokeObjectURL，防止导出内容常驻内存且不持久化到浏览器本地缓存。
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    URL.revokeObjectURL(url);
  }
}

/**
 * 通过管理端安全通道下载快速导出文件（支持 `csv` 与 `xlsx`，同步上限 10,000 行）。
 *
 * 契约说明：
 * - 使用 `adminClient.fetch` 携带会话 Cookie 与 `cache: "no-store"`，绝不发送 `X-City-Code`；
 * - 服务端返回 RFC 9457 错误（如 400 超出 10,000 行上限、403、500）时直接抛出 `ApiProblemError`，
 *   不触发浏览器下载；
 * - 优先使用响应头 `Content-Disposition` 指定的文件名，缺失时回退到按目标格式对齐后的 `fallbackFilename`。
 */
export async function exportAdminCsv(
  request: AdminCsvExportRequest,
  format: QuickExportFormat = request.query?.format ?? "csv",
): Promise<CsvExportResult> {
  const expectedMediaType = format === "xlsx" ? XLSX_MEDIA_TYPE : CSV_MEDIA_TYPE;
  const { data, response } = await fetchCsvResponse(request, format);
  const mediaType = response.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();

  if (!(data instanceof Blob) || mediaType !== expectedMediaType) {
    throw new Error(
      format === "xlsx"
        ? "服务器未返回可下载的 Excel 文件，请稍后重试。"
        : "服务器未返回可下载的 CSV 文件，请稍后重试。",
    );
  }

  const filename =
    parseContentDispositionFilename(response.headers.get("Content-Disposition")) ??
    resolveFallbackFilename(request.fallbackFilename, format);
  request.signal?.throwIfAborted();
  triggerBlobDownload(data, filename);
  return { filename, size: data.size, format };
}
