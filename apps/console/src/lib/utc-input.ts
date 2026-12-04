import { formatUtc } from "@student-union/domain";
import { z } from "zod";

// 控件中的年月日时分始终按 UTC 解释，保持活动和通知的左闭右开窗口及预约公开起点。
export const utcInput = z
  .string()
  .refine((v) => Number.isFinite(Date.parse(`${v}Z`)), "请输入有效的 UTC 日期时间");
export function utcIso(value: string): string {
  return new Date(`${value}Z`).toISOString();
}
export function utcValue(iso: string | undefined | null): string {
  return iso ? formatUtc(iso, "yyyy-MM-dd'T'HH:mm:ss.SSS") : "";
}
