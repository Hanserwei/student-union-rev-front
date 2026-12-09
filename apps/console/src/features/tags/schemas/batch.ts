import type { TagBatchCreateItem } from "../api/batch";

/** 后端 `/api/v1/admin/tags/batch-create` 单次允许的最大条数。 */
export const MAX_TAG_BATCH_CREATE = 50;

/** 逐行解析后的批量新增标签预览项。 */
export interface ParsedTagBatchRow {
  lineNumber: number;
  code: string;
  name: string;
  description: string;
}

/** 批量新增标签文本解析结果。 */
export interface ParsedTagBatchResult {
  rows: ParsedTagBatchRow[];
  errors: string[];
}

/**
 * 解析多行标签录入文本（每行 `编码,名称[,说明]`，兼容中英文逗号），并校验必填项、批次内重码与 50 条上限。
 */
export function parseTagBatchLines(raw: string): ParsedTagBatchResult {
  const lines = raw.split(/\r?\n/);
  const rows: ParsedTagBatchRow[] = [];
  const errors: string[] = [];
  const seenCodes = new Set<string>();

  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = (lines[index] ?? "").trim();
    if (!trimmed) continue;

    const lineNumber = index + 1;
    const parts = trimmed.split(/[,，]/);
    const code = (parts[0] ?? "").trim();
    const name = (parts[1] ?? "").trim();
    const description = parts.slice(2).join(",").trim();

    if (!code || !name) {
      errors.push(`第 ${lineNumber} 行格式不完整，需按「编码,名称[,说明]」填写。`);
      continue;
    }
    const normalizedCode = code.toLowerCase();
    if (seenCodes.has(normalizedCode)) {
      errors.push(`第 ${lineNumber} 行编码「${code}」与前面重复。`);
      continue;
    }
    seenCodes.add(normalizedCode);
    rows.push({ lineNumber, code, name, description });
  }

  if (rows.length > MAX_TAG_BATCH_CREATE) {
    errors.push(`单次最多批量新增 ${MAX_TAG_BATCH_CREATE} 条标签，当前已解析 ${rows.length} 条。`);
  }

  return { rows, errors };
}

/** 将已校验的预览行转换为 OpenAPI `TagBatchCreateItem` 载荷。 */
export function toTagBatchCreateItems(rows: readonly ParsedTagBatchRow[]): TagBatchCreateItem[] {
  return rows.map((row) => ({
    code: row.code,
    name: row.name,
    description: row.description || null,
    enabled: true,
    quickFilter: false,
  }));
}
