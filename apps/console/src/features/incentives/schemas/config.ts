import type { components } from "@student-union/api-client";
import { z } from "zod";
import { publicMediaUrl } from "../../../lib/catalog-validation";
import { utcInput, utcIso } from "../../../lib/utc-input";

const required = z.string().trim().min(1, "请填写此项");
const natural = z
  .string()
  .regex(/^\d+$/, "请输入非负整数")
  .refine((v) => Number.isSafeInteger(Number(v)), "数值超出可精确提交的范围");
const count = natural.refine((v) => Number(v) <= 2_147_483_647, "数值超过允许范围");
const sortOrder = z
  .string()
  .regex(/^-?\d+$/, "请输入整数")
  .refine((v) => Number(v) >= -2_147_483_648 && Number(v) <= 2_147_483_647, "排序超过允许范围");

export const activitySchema = z
  .object({
    title: required,
    summary: required,
    body: required,
    coverUrl: publicMediaUrl.or(z.literal("")),
    startsAt: utcInput,
    endsAt: utcInput,
    sortOrder,
  })
  .refine((v) => Date.parse(`${v.endsAt}Z`) > Date.parse(`${v.startsAt}Z`), {
    path: ["endsAt"],
    message: "结束时间必须晚于开始时间",
  });
export type ActivityForm = z.input<typeof activitySchema>;
export const taskSchema = z.object({
  code: required,
  title: required,
  description: required,
  enabled: z.boolean(),
  targetValue: count.refine((v) => Number(v) > 0, "目标值必须为正整数"),
  rewardPoints: natural,
  rewardReputation: natural,
  sortOrder,
});
export type TaskForm = z.input<typeof taskSchema>;
export const progressSchema = z.object({
  userId: z.uuid("请输入有效的会员 UUID"),
  observed: count,
});
export const thresholdHint = "四级信誉门槛严格递增且一级门槛固定为 0";
export function badgeSchema(tier: number, ladder: components["schemas"]["AdminBadge"][]) {
  return z.object({
    name: required,
    description: required,
    iconKey: required,
    enabled: z.boolean(),
    requiredReputation: natural.refine((raw) => {
      const threshold = Number(raw);
      return (
        (tier !== 1 || threshold === 0) &&
        ladder.every(
          (other) =>
            other.tierLevel === tier ||
            (other.tierLevel < tier
              ? other.requiredReputation < threshold
              : other.requiredReputation > threshold),
        )
      );
    }, thresholdHint),
  });
}
export const sampleSchema = z
  .object({
    telegramUserId: natural.refine((v) => Number(v) > 0, "请输入正整数 Telegram 用户 ID"),
    statDate: z.iso.date("请输入有效 UTC 日期"),
    messageCount: count,
    sampledAt: utcInput,
  })
  .refine(
    (v) =>
      !utcInput.safeParse(v.sampledAt).success ||
      (utcIso(v.sampledAt).slice(0, 10) >= v.statDate &&
        Date.parse(`${v.sampledAt}Z`) <= Date.now()),
    { path: ["sampledAt"], message: "采样时间须在统计日开始后，且不能晚于当前时间" },
  );
