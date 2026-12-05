import { z } from "zod";

export const maxPosition = 2147483647;

export const position = z
  .string()
  .regex(/^\d+$/, "请输入非负整数")
  .refine((value) => Number(value) <= maxPosition, "排序超过允许范围");
