import type { components } from "@student-union/api-client";
import { z } from "zod";
import { displayCodeSchema, publicMediaUrl, publicUrl } from "../../../lib/catalog-validation";

const required = z.string().trim().min(1, "请填写此项");
const int32Limit = z.string().refine((n) => Number(n) <= 2_147_483_647, "数值超出范围");
const optionalAge = z.string().regex(/^\d*$/, "请输入非负整数").pipe(int32Limit);
const optionalPositive = z
  .string()
  .refine((n) => n === "" || (/^\d+$/.test(n) && Number(n) > 0), "请输入正整数")
  .pipe(int32Limit);
const positive = optionalPositive.refine((n) => n !== "", "请输入正整数");
export const channels = z.enum(["TELEGRAM", "WECHAT", "QQ", "YUNI", "PHONE"]);
export const channelLabels = {
  TELEGRAM: "Telegram",
  WECHAT: "微信",
  QQ: "QQ",
  YUNI: "Yuni",
  PHONE: "电话",
} as const satisfies Record<z.infer<typeof channels>, string>;
export const channelPlaceholders = {
  TELEGRAM: "https://t.me/username",
  WECHAT: "https://example.com/wechat",
  QQ: "https://example.com/qq",
  YUNI: "https://example.com/yuni",
  PHONE: "https://example.com/contact",
} as const satisfies Record<z.infer<typeof channels>, string>;
export const mediaTypes = z.enum(["IMAGE", "VIDEO"]);
export const listingFormSchema = z.object({
  cityCode: required,
  districtId: z.guid("请选择行政区"),
  displayCode: displayCodeSchema,
  profile: z.object({
    stageName: required,
    landmark: z.string(),
    profileSummary: z.string(),
    serviceDescription: z.string(),
    age: optionalAge,
    heightCm: optionalPositive,
    weightDescription: z
      .string()
      .trim()
      .refine((v) => [...v].length <= 80, "体重说明最多 80 字"),
    cupDescription: z
      .string()
      .trim()
      .refine((v) => [...v].length <= 40, "罩杯说明最多 40 字"),
    publicVerifiedOn: z.iso.date("日期格式无效").or(z.literal("")),
    verifiedBadge: z.boolean(),
  }),
  offers: z.array(
    z.object({
      key: z.string(),
      label: required,
      priceAmount: positive,
      currency: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^(?:[A-Z]{3})?$/, "请填写三位大写币种代码"),
      serviceCount: positive,
      durationMinutes: optionalPositive,
    }),
  ),
  contacts: z.array(
    z
      .object({
        key: z.string(),
        channel: channels,
        displayLabel: required,
        externalUrl: publicUrl.or(z.literal("")),
        available: z.boolean(),
      })
      .refine((v) => v.available === Boolean(v.externalUrl), {
        path: ["externalUrl"],
        message: "可用入口须填写公开链接，停用时请清空链接",
      }),
  ),
  publicMedia: z.array(
    z.object({
      key: z.string(),
      mediaType: mediaTypes,
      url: publicMediaUrl,
      thumbnailUrl: publicMediaUrl.or(z.literal("")),
    }),
  ),
  tagIds: z.array(z.guid()),
});
export type ListingValues = z.infer<typeof listingFormSchema>;
type Detail = components["schemas"]["AdminListingDetail"];
export function listingDefaults(cityCode: string, d?: Detail): ListingValues {
  return {
    cityCode: d?.cityCode ?? cityCode,
    districtId: d?.districtId ?? "",
    displayCode: d?.displayCode ?? "",
    profile: {
      stageName: d?.stageName ?? "",
      landmark: d?.landmark ?? "",
      profileSummary: d?.profileSummary ?? "",
      serviceDescription: d?.serviceDescription ?? "",
      age: String(d?.age ?? ""),
      heightCm: String(d?.heightCm ?? ""),
      weightDescription: d?.weightDescription ?? "",
      cupDescription: d?.cupDescription ?? "",
      publicVerifiedOn: d?.publicVerifiedOn ?? "",
      verifiedBadge: d?.verifiedBadge ?? false,
    },
    offers: [...(d?.offers ?? [])]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((o) => ({
        key: o.id ?? crypto.randomUUID(),
        label: o.label ?? "",
        priceAmount: String(o.priceAmount),
        currency: o.currency ?? "CNY",
        serviceCount: String(o.serviceCount),
        durationMinutes: String(o.durationMinutes ?? ""),
      })),
    contacts: [...(d?.contacts ?? [])]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => ({
        key: c.id ?? crypto.randomUUID(),
        channel: c.channel ?? "TELEGRAM",
        displayLabel: c.displayLabel ?? "",
        externalUrl: c.externalUrl ?? "",
        available: c.available,
      })),
    publicMedia: [...(d?.publicMedia ?? [])]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((m) => ({
        key: m.id ?? crypto.randomUUID(),
        mediaType: m.mediaType ?? "IMAGE",
        url: m.url ?? "",
        thumbnailUrl: m.thumbnailUrl ?? "",
      })),
    tagIds: d?.tagIds ?? [],
  };
}
export function listingPayload(v: ListingValues): components["schemas"]["ListingDraftRequest"] {
  const { profile: p } = v;
  return {
    cityCode: v.cityCode,
    districtId: v.districtId,
    displayCode: v.displayCode.trim(),
    profile: {
      ...p,
      age: p.age ? Number(p.age) : null,
      heightCm: p.heightCm ? Number(p.heightCm) : null,
      weightDescription: p.weightDescription.trim() || null,
      cupDescription: p.cupDescription.trim() || null,
      publicVerifiedOn: p.publicVerifiedOn || null,
    },
    offers: v.offers.map((o, sortOrder) => ({
      label: o.label.trim(),
      priceAmount: Number(o.priceAmount),
      currency: o.currency.trim().toUpperCase() || null,
      serviceCount: Number(o.serviceCount),
      durationMinutes: o.durationMinutes ? Number(o.durationMinutes) : null,
      sortOrder,
    })),
    contacts: v.contacts.map((c, sortOrder) => ({
      channel: c.channel,
      available: c.available,
      displayLabel: c.displayLabel.trim(),
      externalUrl: c.externalUrl.trim() || null,
      sortOrder,
    })),
    publicMedia: v.publicMedia.map((m, sortOrder) => ({
      mediaType: m.mediaType,
      url: m.url.trim(),
      thumbnailUrl: m.thumbnailUrl.trim() || null,
      sortOrder,
    })),
    tagIds: v.tagIds,
  };
}
