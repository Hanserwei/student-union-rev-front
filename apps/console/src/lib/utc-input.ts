import { formatUtc } from "@student-union/domain";
import { z } from "zod";

// 文本编辑允许输入半成品，提交时必须是有效自然日和最多毫秒精度的无偏移墙钟时间。
function wallTime(message: string): z.ZodType<string, string> {
  return z.iso
    .datetime({ local: true, error: message })
    .refine((value) => !/^0000|Z$|\.\d{4,}$/.test(value), message);
}

export const utcInput = wallTime("请输入有效的 UTC 日期时间");
export const localInput = wallTime("请输入有效的本地时间");
// UTC 表单固定补 Z，避免浏览器所在时区改变预约或半开窗口的绝对边界。
export function utcIso(value: string): string {
  return new Date(`${value}Z`).toISOString();
}
export function utcValue(iso: string | undefined | null): string {
  return iso ? formatUtc(iso, "yyyy-MM-dd'T'HH:mm:ss.SSS") : "";
}
