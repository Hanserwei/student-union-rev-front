import { z } from "zod";

export const position = z
  .string()
  .regex(/^\d+$/, "请输入非负整数")
  .refine((value) => Number(value) <= 2147483647, "排序超过允许范围");
