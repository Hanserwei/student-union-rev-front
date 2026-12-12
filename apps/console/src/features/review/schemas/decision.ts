import { z } from "zod";
import { localInput } from "../../../lib/utc-input";

const checked = z.boolean().refine((value) => value, "请独立核对并勾选");

export const decisionSchema = z.object({
  contentLawful: checked,
  publicationAuthorized: checked,
  evidenceVerified: z.boolean(),
  authorizedMediaBonus: z.boolean(),
  publicSignatureAuthorized: z.boolean(),
  note: z.string(),
  publicVerifierLabel: z.string().trim().max(80, "公开署名最多 80 个字符"),
  verifiedAt: localInput
    .or(z.literal(""))
    .refine((v) => !v || new Date(v).getTime() <= Date.now(), "核验时间须为当前或更早的时间"),
});
