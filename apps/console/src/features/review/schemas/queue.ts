import { z } from "zod";

export const reviewCitySearch = z.object({
  reviewCity: z.string().trim().min(1).optional().catch(undefined),
});
export const complianceLabels = {
  PENDING: "待核验",
  VERIFIED: "已核验",
  REVOKED: "已撤销",
} as const;
export const publishLabels = { DRAFT: "草稿", PUBLISHED: "已发布", UNPUBLISHED: "已下架" } as const;
const paging = z.object({
  page: z.coerce.number().int().nonnegative().default(0).catch(0),
  size: z.coerce.number().int().min(1).max(100).default(20).catch(20),
});
function boundedPage<T extends { page: number; size: number }>(search: T): T {
  return { ...search, page: Math.min(search.page, Math.floor(10_000 / search.size)) };
}
const compliance = z.enum(["PENDING", "VERIFIED", "REVOKED"]);
export const listingQueueSearch = paging
  .extend({
    complianceStatus: compliance.default("PENDING").catch("PENDING"),
    publishStatus: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]).optional().catch(undefined),
    q: z.string().trim().min(1).optional().catch(undefined),
  })
  .transform(boundedPage);
export const reportQueueSearch = paging
  .extend({
    reviewStatus: z
      .enum(["ALL", "PENDING_REVIEW", "APPROVED", "REJECTED"])
      .default("PENDING_REVIEW")
      .catch("PENDING_REVIEW"),
    complianceStatus: compliance.optional().catch(undefined),
    listingId: z.guid().optional().catch(undefined),
    hasEvidence: z.boolean().optional().catch(undefined),
    pinned: z.boolean().optional().catch(undefined),
  })
  .transform(boundedPage);

export type ListingQueueSearch = z.output<typeof listingQueueSearch>;
export type ReportQueueSearch = z.output<typeof reportQueueSearch>;
