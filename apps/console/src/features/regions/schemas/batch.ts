import type { DistrictBatchCreateItem } from "../api/batch";

/** 后端 `/api/v1/admin/regions/cities/{cityCode}/districts/batch-create` 单次上限。 */
export const MAX_DISTRICT_BATCH_CREATE = 50;

/** 逐行解析后的批量新增行政区预览项。 */
export interface ParsedDistrictBatchRow {
  lineNumber: number;
  code: string;
  name: string;
}

/** 批量新增行政区文本解析结果。 */
export interface ParsedDistrictBatchResult {
  rows: ParsedDistrictBatchRow[];
  errors: string[];
}

/**
 * 解析多行行政区录入文本（每行 `code,name`，兼容中英文逗号），并校验必填项、批次内重码与 50 条上限。
 */
export function parseDistrictBatchLines(raw: string): ParsedDistrictBatchResult {
  const lines = raw.split(/\r?\n/);
  const rows: ParsedDistrictBatchRow[] = [];
  const errors: string[] = [];
  const seenCodes = new Set<string>();

  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = (lines[index] ?? "").trim();
    if (!trimmed) continue;

    const lineNumber = index + 1;
    const parts = trimmed.split(/[,，]/);
    const code = (parts[0] ?? "").trim();
    const name = parts.slice(1).join(",").trim();

    if (!code || !name) {
      errors.push(`第 ${lineNumber} 行格式不完整，需按「编码,名称」填写。`);
      continue;
    }
    const normalizedCode = code.toLowerCase();
    if (seenCodes.has(normalizedCode)) {
      errors.push(`第 ${lineNumber} 行编码「${code}」与前面重复。`);
      continue;
    }
    seenCodes.add(normalizedCode);
    rows.push({ lineNumber, code, name });
  }

  if (rows.length > MAX_DISTRICT_BATCH_CREATE) {
    errors.push(
      `单次最多批量新增 ${MAX_DISTRICT_BATCH_CREATE} 个行政区，当前已解析 ${rows.length} 个。`,
    );
  }

  return { rows, errors };
}

/** 将已校验的行政区预览行转换为 OpenAPI `DistrictBatchCreateItem` 载荷。 */
export function toDistrictBatchCreateItems(
  rows: readonly ParsedDistrictBatchRow[],
): DistrictBatchCreateItem[] {
  return rows.map((row) => ({
    code: row.code,
    name: row.name,
    enabled: true,
  }));
}
