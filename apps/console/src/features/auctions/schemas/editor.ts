import type { components } from "@student-union/api-client";
import { z } from "zod";
import { publicMediaUrl } from "../../../lib/catalog-validation";
import { utcInput, utcIso, utcValue } from "../../../lib/utc-input";
import type { AuctionDetail } from "../api/queries";

type Schema = components["schemas"];
const whole = z
  .string()
  .regex(/^\d+$/, "请输入非负整数")
  .refine((value) => Number.isSafeInteger(Number(value)), "数值超出可精确表示的范围");
const seconds = whole.refine((value) => Number(value) <= 2147483647, "秒数超出范围");
const price = whole.refine((value) => Number(value) > 0, "积分必须为正整数");
export const editorSchema = z
  .object({
    title: z.string().trim().min(1, "请输入场次名称"),
    itemDescription: z.string(),
    rulesText: z.string(),
    noticeText: z.string(),
    coverUrl: publicMediaUrl.or(z.literal("")),
    startsAt: utcInput,
    scheduledEndsAt: utcInput,
    initialStatus: z.enum(["SCHEDULED", "ACTIVE"]),
    startingPrice: price,
    minBidIncrement: price,
    antiSnipingWindowSeconds: seconds,
    extensionStepSeconds: seconds,
    maxTotalExtensionSeconds: seconds,
    rewardQualificationCode: z.string().trim().min(1, "请输入资格编码"),
    rewardQualificationName: z.string().trim().min(1, "请输入资格名称"),
  })
  .refine((v) => Date.parse(`${v.scheduledEndsAt}Z`) > Date.parse(`${v.startsAt}Z`), {
    path: ["scheduledEndsAt"],
    message: "原定截止必须晚于开始时间",
  });
export type EditorValues = z.output<typeof editorSchema>;
export function editorDefaults(detail?: AuctionDetail): EditorValues {
  const rules = detail?.rules;
  return {
    title: detail?.title ?? "",
    itemDescription: detail?.itemDescription ?? "",
    rulesText: detail?.rulesText ?? "",
    noticeText: detail?.noticeText ?? "",
    coverUrl: detail?.coverUrl ?? "",
    initialStatus: "SCHEDULED",
    startsAt: utcValue(detail?.startsAt),
    scheduledEndsAt: utcValue(detail?.scheduledEndsAt),
    startingPrice: String(rules?.startingPrice ?? 200),
    minBidIncrement: String(rules?.minBidIncrement ?? 100),
    antiSnipingWindowSeconds: String(rules?.antiSnipingWindowSeconds ?? 60),
    extensionStepSeconds: String(rules?.extensionStepSeconds ?? 30),
    maxTotalExtensionSeconds: String(rules?.maxTotalExtensionSeconds ?? 300),
    rewardQualificationCode: rules?.rewardQualificationCode ?? "SAPPER",
    rewardQualificationName: rules?.rewardQualificationName ?? "工兵",
  };
}
export function auctionFields(
  value: EditorValues,
): Omit<Schema["AuctionRevision"], "expectedVersion"> {
  return {
    title: value.title.trim(),
    itemDescription: value.itemDescription,
    rulesText: value.rulesText,
    noticeText: value.noticeText,
    coverUrl: value.coverUrl || null,
    startsAt: utcIso(value.startsAt),
    scheduledEndsAt: utcIso(value.scheduledEndsAt),
    rules: {
      startingPrice: Number(value.startingPrice),
      minBidIncrement: Number(value.minBidIncrement),
      antiSnipingWindowSeconds: Number(value.antiSnipingWindowSeconds),
      extensionStepSeconds: Number(value.extensionStepSeconds),
      maxTotalExtensionSeconds: Number(value.maxTotalExtensionSeconds),
      rewardQualificationCode: value.rewardQualificationCode.trim(),
      rewardQualificationName: value.rewardQualificationName.trim(),
    },
  };
}
