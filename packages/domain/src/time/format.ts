import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import { type Instant, instantDate } from "./instant";

/** 按 UTC 输出日期时间；默认精确到秒，可传 date-fns 格式串（如 yyyy-MM-dd）。 */
export function formatUtc(instant: Instant, pattern = "yyyy-MM-dd HH:mm:ss"): string {
  // 后端按 UTC 自然日结算，显示日期与结算日期都不能借用浏览器当天的偏移。
  return format(instantDate(instant), pattern, { in: tz("UTC") });
}

/** 按给定 IANA 时区格式化；省略时区时使用用户本地时区，包含该时点的夏令时规则。 */
export function formatLocal(
  instant: Instant,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  pattern = "yyyy-MM-dd HH:mm:ss",
): string {
  return format(instantDate(instant), pattern, { in: tz(timeZone) });
}
