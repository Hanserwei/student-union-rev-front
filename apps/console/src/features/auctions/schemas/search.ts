import { z } from "zod";
import { catalogPageSearch, limitCatalogPage } from "../../../lib/catalog-search";

const paging = catalogPageSearch.pick({ page: true, size: true });
const instant = z.iso.datetime({ offset: true }).optional().catch(undefined);
const id = z.guid().optional().catch(undefined);
export const statusLabels = {
  SCHEDULED: "待上架",
  ACTIVE: "已上架",
  SETTLED: "已交割",
  CANCELLED: "已取消",
} as const;
export const auctionSearch = paging
  .extend({
    status: z.enum(["SCHEDULED", "ACTIVE", "SETTLED", "CANCELLED"]).optional().catch(undefined),
    from: instant,
    to: instant,
  })
  .transform(limitCatalogPage);
const textFilter = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
  .pipe(z.string().trim().min(1))
  .optional()
  .catch(undefined);
export const qualificationSearch = paging
  .extend({
    q: textFilter,
    userId: id,
    auctionId: id,
    qualificationCode: textFilter,
  })
  .transform(limitCatalogPage);
export const activitySearch = paging
  .extend({ tab: z.enum(["bids", "holds"]).catch("bids").default("bids") })
  .transform(limitCatalogPage);
export type AuctionSearch = z.output<typeof auctionSearch>;
export type QualificationSearch = z.output<typeof qualificationSearch>;
