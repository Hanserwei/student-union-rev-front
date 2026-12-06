import { formatUtc } from "@student-union/domain";
import { z } from "zod";
import { catalogPageSearch, limitCatalogPage } from "../../../lib/catalog-search";

const paging = catalogPageSearch.pick({ page: true, size: true });
export const activityStatus = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export const activityLabels = { DRAFT: "草稿", PUBLISHED: "已发布", ARCHIVED: "已归档" } as const;
export const activitySearch = paging
  .extend({
    publishStatus: activityStatus.or(z.literal("")).catch("").default(""),
  })
  .transform(limitCatalogPage);
// UTC 自然日的长度固定，跨本地夏令时和月末时仍取同一个结算日。
export function previousUtcDay(): string {
  return formatUtc(Date.now() - 86_400_000, "yyyy-MM-dd");
}
const textFilter = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
  .pipe(z.string().trim().min(1))
  .optional()
  .catch(undefined);
export const rankingSearch = paging
  .extend({
    statDate: z.iso.date().catch(previousUtcDay).default(previousUtcDay),
    q: textFilter,
  })
  .transform(limitCatalogPage);
export type ActivitySearch = z.output<typeof activitySearch>;
export type RankingSearch = z.output<typeof rankingSearch>;
