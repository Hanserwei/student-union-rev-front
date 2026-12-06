import { z } from "zod";
import { catalogPageSearch, limitCatalogPage } from "../../../lib/catalog-search";

export const statusLabels = { ACTIVE: "活跃", SUSPENDED: "已停用" } as const;
export const referralLabels = {
  PENDING_TELEGRAM_BINDING: "待绑定 Telegram",
  QUALIFIED: "已生效",
} as const;
const page = catalogPageSearch.pick({ page: true, size: true });
// Router 会把直接粘贴的数字或布尔形查询串解析为 JSON 值，检索仍按输入文本执行。
const textFilter = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
  .pipe(z.string().trim().min(1))
  .optional()
  .catch(undefined);
export const userSearch = page
  .extend({
    q: textFilter,
    status: z.enum(["ACTIVE", "SUSPENDED"]).optional().catch(undefined),
    role: z.enum(["GUEST", "MEMBER", "REVIEWER", "ADMIN"]).optional().catch(undefined),
    telegramBound: z
      .union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")])
      .optional()
      .catch(undefined),
    reviewCityCode: textFilter,
  })
  .transform(limitCatalogPage);

export const referralIdField = z.guid("请输入有效的会员 ID（UUID）").or(z.literal(""));
export const referralSearch = page
  .extend({
    q: textFilter,
    inviterUserId: z.guid().optional().catch(undefined),
    inviteeUserId: z.guid().optional().catch(undefined),
    status: z.enum(["PENDING_TELEGRAM_BINDING", "QUALIFIED"]).optional().catch(undefined),
  })
  .transform(limitCatalogPage);
export type UserSearch = z.output<typeof userSearch>;
export type ReferralSearch = z.output<typeof referralSearch>;
