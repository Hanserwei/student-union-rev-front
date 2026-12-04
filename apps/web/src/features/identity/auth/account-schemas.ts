import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "请输入用户名").max(128, "用户名最多 128 个字符"),
  password: z.string().min(1, "请输入密码").max(1024, "密码过长"),
});

// 服务端使用 BCrypt，以 UTF-8 字节数限制口令长度。
const password = z
  .string()
  .min(8, "密码至少 8 位")
  .regex(/\p{L}/u, "密码须包含字母")
  .regex(/\p{Nd}/u, "密码须包含数字")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "密码最多 72 字节");

export const registerSchema = z
  .object({
    username: z
      .string()
      .regex(/^[\p{L}\p{N}_.-]{3,32}$/u, "用户名为 3–32 位字母、数字、下划线、点或短横线"),
    password,
    confirmPassword: z.string().min(1, "请再次输入密码"),
    inviteCode: z.string().trim().max(32, "邀请码最多 32 个字符"),
    captchaToken: z.string(),
    pendingTelegramToken: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "两次输入的密码不一致",
  });

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "请输入当前密码"),
    newPassword: password,
    confirmNewPassword: z.string().min(1, "请再次输入新密码"),
  })
  .refine((value) => value.newPassword === value.confirmNewPassword, {
    path: ["confirmNewPassword"],
    message: "两次输入的新密码不一致",
  });
