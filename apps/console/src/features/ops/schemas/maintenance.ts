import { z } from "zod";

const reason = z.string().trim().min(1, "请填写操作理由").max(500, "操作理由最多 500 字");
function integerInput(min: number, max: number) {
  return z
    .string()
    .regex(/^\d+$/, "请输入整数")
    .refine(
      (value) => Number(value) >= min && Number(value) <= max,
      `数值应在 ${min} 至 ${max} 之间`,
    );
}
export const purgeFormSchema = z.object({
  limit: integerInput(1, 200),
  includeOrphans: z.boolean(),
  reason,
});
export const batchFormSchema = z.object({ olderThanSeconds: integerInput(0, 86400), reason });
