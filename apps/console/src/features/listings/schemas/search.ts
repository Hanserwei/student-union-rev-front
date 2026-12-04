import { z } from "zod";
import {
  catalogCitySearch,
  catalogPageSearch,
  limitCatalogPage,
} from "../../../lib/catalog-search";
export const availability = z.enum(["OPEN", "RESTING", "UNKNOWN"]);
export const availabilityLabels = { OPEN: "营业中", RESTING: "休息中", UNKNOWN: "未知" } as const;
export const compliance = z.enum(["PENDING", "VERIFIED", "REVOKED"]);
export const complianceLabels = {
  PENDING: "待核验",
  VERIFIED: "已核验",
  REVOKED: "已撤销",
} as const;
export const listingFilterFields = catalogPageSearch.extend({
  q: z.string().trim().catch("").default(""),
  districtId: z.guid().or(z.literal("")).catch("").default(""),
  availabilityStatus: availability.or(z.literal("")).catch("").default(""),
  complianceStatus: compliance.or(z.literal("")).catch("").default(""),
});
export const listingSearch = listingFilterFields.transform(limitCatalogPage);
export const listingDetailSearch = catalogCitySearch.extend({
  tab: z.enum(["profile", "operations", "media"]).catch("profile").default("profile"),
});
