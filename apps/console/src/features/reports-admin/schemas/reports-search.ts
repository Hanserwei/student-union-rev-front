import { z } from "zod";

export const reportAdminSearch = z.object({
  cityCode: z.string().trim().min(1).optional().catch(undefined),
  reviewStatus: z
    .enum(["ALL", "PENDING_REVIEW", "APPROVED", "REJECTED"])
    .optional()
    .catch(undefined),
  complianceStatus: z.enum(["PENDING", "VERIFIED", "REVOKED"]).optional().catch(undefined),
  page: z.coerce.number().int().min(0).optional().catch(undefined),
  size: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
});
export type ReportSearch = z.infer<typeof reportAdminSearch>;
export const complianceLabels = {
  PENDING: "待核验",
  VERIFIED: "合规有效",
  REVOKED: "已撤销",
} as const;
