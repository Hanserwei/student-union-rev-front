import dayjs, { type Dayjs } from "dayjs";
import utc from "dayjs/plugin/utc";

// UTC 字段表示服务端墙钟时间，不能被浏览器的本地时区或夏令时改写。
dayjs.extend(utc);

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATETIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

/**
 * 严格按指定时区解析无偏移墙钟字符串（`YYYY-MM-DD` 或 `YYYY-MM-DDTHH:mm[:ss[.SSS]]`）。
 *
 * 拒绝 `0000` 年与非法自然日（如 `2026-02-30` 自动顺延）；UTC 模式始终通过 `dayjs.utc` 构造，
 * 避免浏览器本地时区或夏令时跳变改写绝对时间边界，同时完整保留 3 位毫秒精度。
 */
export function parseWallClock(
  raw: string,
  timeZone: "UTC" | "local",
  dateOnly: boolean,
): Dayjs | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (dateOnly) {
    const match = DATE_PATTERN.exec(trimmed);
    if (!match) return null;
    const [, year, month, day] = match;
    if (!year || year === "0000" || !month || !day) return null;
    const iso = `${year}-${month}-${day}T00:00:00.000`;
    const parsed = timeZone === "UTC" ? dayjs.utc(iso) : dayjs(iso);
    if (!parsed.isValid() || parsed.format("YYYY-MM-DD") !== `${year}-${month}-${day}`) return null;
    return parsed;
  }

  const match = DATETIME_PATTERN.exec(trimmed);
  if (!match) return null;
  const [, year, month, day, hour, minute, second, millisecond] = match;
  if (!year || year === "0000" || !month || !day || !hour || !minute) return null;

  const hh = Number(hour);
  const mm = Number(minute);
  const ss = second ? Number(second) : 0;
  if (hh > 23 || mm > 59 || ss > 59) return null;

  const secPart = second ?? "00";
  const msPart = (millisecond ?? "000").padEnd(3, "0");
  const iso = `${year}-${month}-${day}T${hour}:${minute}:${secPart}.${msPart}`;
  const parsed = timeZone === "UTC" ? dayjs.utc(iso) : dayjs(iso);
  if (
    !parsed.isValid() ||
    parsed.format("YYYY-MM-DD") !== `${year}-${month}-${day}` ||
    parsed.format("HH:mm:ss.SSS") !== `${hour}:${minute}:${secPart}.${msPart}`
  ) {
    return null;
  }
  return parsed;
}
