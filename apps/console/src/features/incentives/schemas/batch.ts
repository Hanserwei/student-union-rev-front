import type { components } from "@student-union/api-client";
import { formatUtc } from "@student-union/domain";
import { z } from "zod";
import { utcInput, utcIso } from "../../../lib/utc-input";
import { progressSchema } from "./config";

type Schema = components["schemas"];

/** 限时活动批量操作单次上限。 */
export const MAX_ACTIVITY_BATCH = 100;
/** 任务规则批量启停/删除单次上限。 */
export const MAX_TASK_BATCH = 100;
/** 单个任务批量同步多会员进度单次上限。 */
export const MAX_TASK_PROGRESS_BATCH = 100;
/** 批量补录 Telegram 发言采样单次上限。 */
export const MAX_SPEECH_SAMPLE_BATCH = 200;
/** 批量补结历史日榜单次最大 UTC 天数。 */
export const MAX_RANKING_SETTLE_DAYS = 31;

const MAX_INT32 = 2_147_483_647;
const MS_PER_UTC_DAY = 86_400_000;

const utcDateSchema = z.iso.date();
const isoUtcDateTimeSchema = z.iso.datetime();

/** 逐行解析后的批量任务进度预览项。 */
export interface ParsedTaskProgressRow {
  lineNumber: number;
  rawLine: string;
  userId: string;
  observedValue: number | null;
  status: "valid" | "duplicate" | "invalid";
  error?: string;
}

/** 批量任务进度文本解析结果。 */
export interface ParsedTaskProgressResult {
  rows: ParsedTaskProgressRow[];
  validItems: Schema["TaskProgressBatchItem"][];
  validCount: number;
  duplicateCount: number;
  invalidCount: number;
  limitError?: string;
}

/** 逐行解析后的批量发言采样预览项。 */
export interface ParsedSpeechSampleRow {
  lineNumber: number;
  rawLine: string;
  telegramUserId: number | null;
  telegramUserIdRaw: string;
  messageCount: number | null;
  messageCountRaw: string;
  statDate: string;
  sampledAtIso: string | null;
  sampledAtRaw: string;
  status: "valid" | "duplicate" | "invalid";
  error?: string;
}

/** 批量发言采样文本解析结果。 */
export interface ParsedSpeechSampleResult {
  rows: ParsedSpeechSampleRow[];
  validItems: Schema["SpeechSampleRequest"][];
  validCount: number;
  duplicateCount: number;
  invalidCount: number;
  limitError?: string;
}

/** 批量补结多日榜单的日期展开结果。 */
export interface ExpandedRankingDatesResult {
  dates: string[];
  error?: string;
}

function splitBatchColumns(line: string): string[] {
  // 逗号和 Tab 表格中的空单元格占据列位，只有空格分隔的手工输入可以折叠连续空白。
  const parts = /[,，]/.test(line)
    ? line.split(/[,，]/)
    : line.includes("\t")
      ? line.split("\t")
      : line.trim().split(/\s+/);
  return parts.map((part) =>
    part
      .trim()
      .replace(/^"([^"]*)"$/, "$1")
      .trim(),
  );
}

function isTaskProgressHeader(parts: string[]): boolean {
  if (parts.length !== 2) return false;
  const first = (parts[0] ?? "").toLowerCase();
  const second = (parts[1] ?? "").toLowerCase();
  const firstIsHeader = first === "userid" || first === "user_id" || first === "会员uuid";
  const secondIsHeader =
    second === "observedvalue" ||
    second === "observed_value" ||
    second === "observed" ||
    second === "累计观测值" ||
    second === "观测值";
  return firstIsHeader && secondIsHeader;
}

function isSpeechSampleHeader(parts: string[]): boolean {
  if (parts.length < 2 || parts.length > 4) return false;
  const first = (parts[0] ?? "").toLowerCase();
  return (
    first === "telegramuserid" ||
    first === "telegram_user_id" ||
    first === "tgid" ||
    first === "telegram用户id" ||
    first === "telegram 用户 id"
  );
}

function parseNonNegativeInt32(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num > MAX_INT32) return null;
  return num;
}

function parsePositiveSafeInt(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

function normalizeUtcSampledAt(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isoUtcDateTimeSchema.safeParse(trimmed).success) {
    return new Date(trimmed).toISOString();
  }
  // 支持 `YYYY-MM-DD HH:mm[:ss[.SSS]]` 与 `YYYY-MM-DDTHH:mm[:ss[.SSS]]` 两种无偏移 UTC 墙钟输入。
  const wallClock = trimmed.includes(" ") ? trimmed.replace(" ", "T") : trimmed;
  if (utcInput.safeParse(wallClock).success) {
    return utcIso(wallClock);
  }
  return null;
}

/**
 * 解析批量任务进度文本（支持每行 `会员UUID,累计观测值` 或空格/Tab 分隔，兼容可选 CSV 表头）。
 * 标出格式错误行、重复 `userId` 行与有效条数，并校验单次 100 条上限。
 */
export function parseTaskProgressLines(raw: string): ParsedTaskProgressResult {
  const lines = raw.split(/\r?\n/);
  const rows: ParsedTaskProgressRow[] = [];
  const validItems: Schema["TaskProgressBatchItem"][] = [];
  const seenUserIds = new Set<string>();
  let skippedHeader = false;
  let duplicateCount = 0;
  let invalidCount = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parts = splitBatchColumns(line);
    if (!skippedHeader && rows.length === 0 && isTaskProgressHeader(parts)) {
      skippedHeader = true;
      continue;
    }

    const lineNumber = index + 1;
    const rawUserId = parts[0] ?? "";
    const rawObserved = parts[1] ?? "";

    if (parts.length !== 2 || !rawUserId || !rawObserved) {
      invalidCount += 1;
      rows.push({
        lineNumber,
        rawLine: trimmed,
        userId: rawUserId,
        observedValue: null,
        status: "invalid",
        error: "每行须包含两列：会员 UUID 与累计观测值",
      });
      continue;
    }

    const validUuid = progressSchema.shape.userId.safeParse(rawUserId).success;
    const observedValue = parseNonNegativeInt32(rawObserved);

    if (!validUuid) {
      invalidCount += 1;
      rows.push({
        lineNumber,
        rawLine: trimmed,
        userId: rawUserId,
        observedValue,
        status: "invalid",
        error: "会员 UUID 格式无效",
      });
      continue;
    }

    if (observedValue === null) {
      invalidCount += 1;
      rows.push({
        lineNumber,
        rawLine: trimmed,
        userId: rawUserId,
        observedValue: null,
        status: "invalid",
        error: "累计观测值须为非负 32 位整数",
      });
      continue;
    }

    const normalizedId = rawUserId.toLowerCase();
    if (seenUserIds.has(normalizedId)) {
      duplicateCount += 1;
      rows.push({
        lineNumber,
        rawLine: trimmed,
        userId: rawUserId,
        observedValue,
        status: "duplicate",
        error: "与前面行的会员 UUID 重复",
      });
      continue;
    }

    seenUserIds.add(normalizedId);
    rows.push({
      lineNumber,
      rawLine: trimmed,
      userId: rawUserId,
      observedValue,
      status: "valid",
    });
    validItems.push({ userId: normalizedId, observedValue });
  }

  const limitError =
    rows.length > MAX_TASK_PROGRESS_BATCH
      ? `单次最多同步 ${MAX_TASK_PROGRESS_BATCH} 行，当前共解析 ${rows.length} 行。`
      : undefined;

  return {
    rows,
    validItems,
    validCount: validItems.length,
    duplicateCount,
    invalidCount,
    ...(limitError ? { limitError } : {}),
  };
}

/**
 * 解析批量补录 Telegram 发言采样文本。
 * 支持默认 UTC 日期与 UTC 采样时间，行内可写 2 列（`telegramUserId,messageCount`）、
 * 3 列（追加 `statDate`）或 4 列（再追加 `sampledAt`），按 `(telegramUserId, statDate)` 去重并校验 200 条上限。
 */
export function parseSpeechSampleLines(
  raw: string,
  defaults: { statDate: string; sampledAt: string },
  nowMs: number = Date.now(),
): ParsedSpeechSampleResult {
  const lines = raw.split(/\r?\n/);
  const rows: ParsedSpeechSampleRow[] = [];
  const validItems: Schema["SpeechSampleRequest"][] = [];
  const seenKeys = new Set<string>();
  let skippedHeader = false;
  let duplicateCount = 0;
  let invalidCount = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parts = splitBatchColumns(line);
    if (!skippedHeader && rows.length === 0 && isSpeechSampleHeader(parts)) {
      skippedHeader = true;
      continue;
    }

    const lineNumber = index + 1;
    const telegramUserIdRaw = parts[0] ?? "";
    const messageCountRaw = parts[1] ?? "";
    const statDate = (parts[2] ?? "").trim() || defaults.statDate.trim();
    const sampledAtRaw = (parts[3] ?? "").trim() || defaults.sampledAt.trim();

    if (parts.length < 2 || parts.length > 4) {
      invalidCount += 1;
      rows.push({
        lineNumber,
        rawLine: trimmed,
        telegramUserId: null,
        telegramUserIdRaw,
        messageCount: null,
        messageCountRaw,
        statDate,
        sampledAtIso: null,
        sampledAtRaw,
        status: "invalid",
        error: "每行须包含 2 至 4 列：telegramUserId,messageCount[,statDate[,sampledAt]]",
      });
      continue;
    }

    const telegramUserId = parsePositiveSafeInt(telegramUserIdRaw);
    const messageCount = parseNonNegativeInt32(messageCountRaw);
    const statDateValid = utcDateSchema.safeParse(statDate).success;
    const sampledAtIso = normalizeUtcSampledAt(sampledAtRaw);

    let rowError: string | undefined;
    if (telegramUserId === null) {
      rowError = "Telegram 用户 ID 须为正整数";
    } else if (messageCount === null) {
      rowError = "累计发言数须为非负 32 位整数";
    } else if (!statDateValid) {
      rowError = "统计日期须为有效 UTC 日期（YYYY-MM-DD）";
    } else if (!sampledAtIso) {
      rowError = "采样时间须为有效 UTC 日期时间";
    } else if (sampledAtIso.slice(0, 10) < statDate || Date.parse(sampledAtIso) > nowMs) {
      rowError = "采样时间须在统计日开始后，且不能晚于当前 UTC 时间";
    }

    if (rowError || telegramUserId === null || messageCount === null || !sampledAtIso) {
      invalidCount += 1;
      rows.push({
        lineNumber,
        rawLine: trimmed,
        telegramUserId,
        telegramUserIdRaw,
        messageCount,
        messageCountRaw,
        statDate,
        sampledAtIso,
        sampledAtRaw,
        status: "invalid",
        error: rowError ?? "格式校验未通过",
      });
      continue;
    }

    const dedupeKey = `${telegramUserId}:${statDate}`;
    if (seenKeys.has(dedupeKey)) {
      duplicateCount += 1;
      rows.push({
        lineNumber,
        rawLine: trimmed,
        telegramUserId,
        telegramUserIdRaw,
        messageCount,
        messageCountRaw,
        statDate,
        sampledAtIso,
        sampledAtRaw,
        status: "duplicate",
        error: `与前面行的 ${dedupeKey} 重复`,
      });
      continue;
    }

    seenKeys.add(dedupeKey);
    rows.push({
      lineNumber,
      rawLine: trimmed,
      telegramUserId,
      telegramUserIdRaw,
      messageCount,
      messageCountRaw,
      statDate,
      sampledAtIso,
      sampledAtRaw,
      status: "valid",
    });
    validItems.push({
      telegramUserId,
      statDate,
      messageCount,
      sampledAt: sampledAtIso,
    });
  }

  const limitError =
    rows.length > MAX_SPEECH_SAMPLE_BATCH
      ? `单次最多补录 ${MAX_SPEECH_SAMPLE_BATCH} 条采样，当前共解析 ${rows.length} 行。`
      : undefined;

  return {
    rows,
    validItems,
    validCount: validItems.length,
    duplicateCount,
    invalidCount,
    ...(limitError ? { limitError } : {}),
  };
}

/**
 * 将选定的 UTC 起止日期范围展开为升序 `statDates: string[]` 数组。
 *
 * Why: 后端日榜按 UTC 自然日结算，仅允许补结早于当前 UTC 自然日的历史日期，
 * 且单次最多 31 天；在 UTC 时间轴上逐日叠加固定 86,400,000 ms 可避免本地夏令时漂移。
 */
export function expandRankingSettlementDates(
  startDate: string,
  endDate: string,
  nowMs: number = Date.now(),
): ExpandedRankingDatesResult {
  const start = startDate.trim();
  const end = endDate.trim();
  if (!utcDateSchema.safeParse(start).success || !utcDateSchema.safeParse(end).success) {
    return { dates: [], error: "请选择有效的 UTC 起止日期（YYYY-MM-DD）。" };
  }
  if (start > end) {
    return { dates: [], error: "起始日期不能晚于截止日期。" };
  }

  const utcToday = formatUtc(nowMs, "yyyy-MM-dd");
  if (start >= utcToday || end >= utcToday) {
    return {
      dates: [],
      error: `仅允许补结早于今日 UTC（${utcToday}）的历史统计日。`,
    };
  }

  const startMs = Date.parse(`${start}T00:00:00.000Z`);
  const endMs = Date.parse(`${end}T00:00:00.000Z`);
  const totalDays = Math.floor((endMs - startMs) / MS_PER_UTC_DAY) + 1;
  if (totalDays > MAX_RANKING_SETTLE_DAYS) {
    return {
      dates: [],
      error: `单次最多补结 ${MAX_RANKING_SETTLE_DAYS} 天，当前范围包含 ${totalDays} 天。`,
    };
  }

  const dates: string[] = [];
  for (let dayMs = startMs; dayMs <= endMs; dayMs += MS_PER_UTC_DAY) {
    dates.push(formatUtc(dayMs, "yyyy-MM-dd"));
  }
  return { dates };
}
