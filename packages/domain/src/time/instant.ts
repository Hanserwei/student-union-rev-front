import { isValid, parseISO } from "date-fns";

/** 绝对时间点支持 Date、Unix 毫秒或带 Z / 偏移量的 RFC 3339 字符串。 */
export type Instant = Date | number | string;

const timestamp =
  /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i;

export function instantDate(value: Instant): Date {
  if (typeof value === "string" && !timestamp.test(value)) {
    throw new RangeError("时间必须包含明确的 UTC 偏移量");
  }

  const result = typeof value === "string" ? parseISO(value.toUpperCase()) : new Date(value);
  if (!isValid(result)) {
    throw new RangeError("无效的时间点");
  }
  return result;
}
