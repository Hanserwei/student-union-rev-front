import { z } from "zod";
import { catalogPageSearch, limitCatalogPage } from "../../../lib/catalog-search";

export const accountSearch = catalogPageSearch
  .pick({ page: true, size: true })
  .extend({
    tab: z.enum(["points", "reputation"]).catch("points").default("points"),
  })
  .transform(limitCatalogPage);

export const adjustmentForm = z.object({
  kind: z.enum(["POINTS", "REPUTATION"]),
  direction: z.enum(["CREDIT", "DEBIT"]),
  amount: z
    .string()
    .regex(/^[1-9]\d*$/, "请输入正整数")
    .refine(
      (s) => s.length < 19 || (s.length === 19 && s <= "9223372036854775807"),
      "数额超过 64 位整数上限",
    ),
  reason: z.string().trim().min(1, "请填写操作理由").max(500, "理由最多 500 字"),
});
