import { z } from "zod";
import { pagingSchema } from "../../../lib/paging";

export const availabilityLabels = { OPEN: "营业中", RESTING: "休息中", UNKNOWN: "待确认" } as const;
export const sortLabels = {
  TIME_DESC: "最新发布",
  TIME_ASC: "最早发布",
  PRICE_ASC: "价格从低到高",
  PRICE_DESC: "价格从高到低",
} as const;

const tagIds = z
  .union([z.array(z.guid()), z.guid().transform((id) => [id])])
  .transform((ids) => [...new Set(ids)].sort())
  .optional()
  .catch(undefined);

export const garageSchema = z.intersection(
  pagingSchema,
  z.object({
    districtId: z.guid().optional().catch(undefined),
    tagIds,
    quickTagCode: z.string().trim().min(1).optional().catch(undefined),
    availability: z.enum(["OPEN", "RESTING", "UNKNOWN"]).optional().catch(undefined),
    sort: z
      .enum(["TIME_DESC", "TIME_ASC", "PRICE_ASC", "PRICE_DESC"])
      .default("TIME_DESC")
      .catch("TIME_DESC"),
  }),
);

export type GarageSearch = z.output<typeof garageSchema>;

// 码点数与后端校验口径一致，避免把一枚增补平面字符按两个 UTF-16 单元计数。
export const keywordSchema = z
  .string()
  .trim()
  .min(1, "请输入搜索词")
  .refine((value) => Array.from(value).length <= 80, "搜索词最多 80 个字符");

export const searchSchema = z.intersection(
  pagingSchema,
  z.object({
    q: z
      .union([z.string(), z.number().transform(String)])
      .pipe(keywordSchema)
      .optional()
      .catch(undefined),
  }),
);

export type SearchParams = z.output<typeof searchSchema>;
