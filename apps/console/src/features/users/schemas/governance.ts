import { z } from "zod";

export const reasonField = z
  .string()
  .trim()
  .min(1, "请填写操作理由")
  .max(500, "操作理由最多 500 字");
export const assignableRole = z.enum(["MEMBER", "REVIEWER", "ADMIN"]);
export const passwordForm = z
  .object({
    newPassword: z
      .string()
      .min(8, "密码至少 8 位")
      .regex(/\p{L}/u, "密码须包含字母")
      .regex(/\p{Nd}/u, "密码须包含数字")
      .refine((v) => new TextEncoder().encode(v).length <= 72, "密码最多 72 字节"),
    confirmation: z.string(),
    reason: reasonField,
  })
  .refine((v) => v.newPassword === v.confirmation, {
    path: ["confirmation"],
    message: "两次输入的密码不一致",
  });
