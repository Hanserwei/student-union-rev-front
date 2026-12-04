import { z } from "zod";

export function normalizeDisplayName(value: string): string {
  return value.replace(/^\p{Zs}+|\p{Zs}+$/gu, "");
}

// 联合字、emoji 序列中的 ZWJ/ZWNJ 有显示含义，其余格式控制及换行须与服务端一并拒绝。
export const displayNameSchema = z
  .string()
  .transform(normalizeDisplayName)
  .refine((value) => value.length > 0 && [...value].length <= 32, "公开昵称须为 1–32 个字符")
  .refine(
    (value) =>
      /[\p{L}\p{N}\p{P}\p{S}]/u.test(value) &&
      !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Cf}]/u.test(value.replace(/[\u200C\u200D]/gu, "")),
    "请输入含可见文字、数字、标点或符号的单行昵称",
  );
