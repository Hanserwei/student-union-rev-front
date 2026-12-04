import type { components } from "@student-union/api-client";
import { z } from "zod";
import { pagingSchema } from "../../../lib/paging";

type Category = NonNullable<components["schemas"]["EntertainmentCard"]["category"]>;

export const categoryLabels = {
  ALL: "全部",
  ZHUALONGJIN: "抓龙筋",
  BANTAO: "半套",
  SILICONE_DOLL: "硅胶娃娃",
  PRIVATE_CINEMA: "私人影院",
  VPN: "VPN",
  OUTCALL: "上门",
} as const satisfies Record<"ALL" | Category, string>;

const categories = z.custom<keyof typeof categoryLabels>(
  (value) => typeof value === "string" && Object.hasOwn(categoryLabels, value),
);
export const discoverTabs = z.enum(["announcements", "entertainments", "faqs"]);
// TanStack Router 会还原 JSON 标量，数字关键词与数字分类仍按原文检索。
const searchText = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
  .optional()
  .catch(undefined);
export const discoverSchema = pagingSchema.and(
  z.object({
    tab: discoverTabs.default("announcements").catch("announcements"),
    category: categories.default("ALL").catch("ALL"),
    q: searchText,
    faqCategory: searchText,
  }),
);
