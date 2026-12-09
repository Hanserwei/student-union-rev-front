import { z } from "zod";
import { reasonField } from "./governance";

/** 后端会员治理与批量调账接口的单次人数上限。 */
export const MAX_USER_BATCH = 100;

/** 批量人工调账表单校验规则（64 位正整数金额与 1–500 字操作理由）。 */
export const batchAdjustmentForm = z.object({
  kind: z.enum(["POINTS", "REPUTATION"]),
  direction: z.enum(["CREDIT", "DEBIT"]),
  amount: z
    .string()
    .regex(/^[1-9]\d*$/, "请输入正整数")
    .refine(
      (s) => s.length < 19 || (s.length === 19 && s <= "9223372036854775807"),
      "数额超过 64 位整数上限",
    ),
  reason: reasonField,
});

export type BatchAdjustmentFormInput = z.input<typeof batchAdjustmentForm>;

/** 批量替换审核员动态分城表单校验规则（允许清空分城，但必须勾选覆盖确认并填写理由）。 */
export const batchReviewCitiesSchema = z.object({
  cityCodes: z.array(z.string()),
  confirmedOverwrite: z.boolean().refine((value) => value, "请先勾选确认覆盖既有动态分城"),
  reason: reasonField,
});

export type BatchReviewCitiesFormValues = z.infer<typeof batchReviewCitiesSchema>;

/**
 * 生成 32 位无横杠随机批次幂等键。
 *
 * Why: 后端 `BatchAdjustmentRequest.batchIdempotencyKey` 限制为 1–40 个非空白/控制字符，
 * 去掉 UUID 中的横杠后为 32 位十六进制字符，同时保留标准 UUID v4 碰撞安全性。
 */
export function generateBatchIdempotencyKey(): string {
  return crypto.randomUUID().replaceAll("-", "");
}

/**
 * 根据调账核心资金参数与目标会员集合生成签名。
 *
 * Why: 仅当账本、方向、金额或目标会员集合发生实质变化时才应更换批次幂等键；
 * 仅修改操作理由或在网络异常后重试时必须保持签名一致以复用原幂等键，防止重复记账。
 */
export function batchAdjustmentSignature(
  params: Pick<BatchAdjustmentFormInput, "kind" | "direction" | "amount">,
  userIds: readonly string[],
): string {
  const normalizedIds = [...userIds].sort();
  return JSON.stringify([params.kind, params.direction, params.amount.trim(), normalizedIds]);
}
