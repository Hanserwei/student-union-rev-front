import type { components } from "@student-union/api-client";
import { z } from "zod";
import { pathSegment, publicMediaUrl } from "../../../lib/catalog-validation";
import { position } from "../../../lib/forms/position";

type Schema = components["schemas"];
export const modeLabels = { TAG_RULE: "规则专区", MANUAL: "手工专区", HYBRID: "混合专区" } as const;
export const collectionSchema = z.object({
  cityCode: z.string().trim().min(1, "请选择城市"),
  title: z.string().trim().min(1, "请填写专区名称"),
  slug: pathSegment,
  sortOrder: position.or(z.literal("")),
  description: z.string(),
  coverUrl: publicMediaUrl.or(z.literal("")),
  ruleMode: z.enum(["MANUAL", "TAG_RULE", "HYBRID"]),
  tagIds: z.array(z.guid()),
  manualListings: z.array(
    z.object({ listingId: z.guid(), sortOrder: z.number().int().nonnegative() }),
  ),
});
export type CollectionValues = z.infer<typeof collectionSchema>;
export function collectionDefaults(
  cityCode: string,
  d?: Schema["AdminCollectionDetail"],
): CollectionValues {
  return {
    cityCode: d?.cityCode ?? cityCode,
    title: d?.title ?? "",
    slug: d?.slug ?? "",
    sortOrder: String(d?.sortOrder ?? 0),
    description: d?.description ?? "",
    coverUrl: d?.coverUrl ?? "",
    ruleMode: d?.ruleMode ?? "TAG_RULE",
    tagIds: d?.tagIds ?? [],
    manualListings: [...(d?.manualListings ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
  };
}
export function collectionPayload(v: CollectionValues): Schema["CreateCollectionRequest"] {
  return {
    ...v,
    title: v.title.trim(),
    slug: v.slug.trim(),
    coverUrl: v.coverUrl || null,
    sortOrder: v.sortOrder ? Number(v.sortOrder) : null,
    tagIds: v.ruleMode === "MANUAL" ? [] : v.tagIds,
    manualListings:
      v.ruleMode === "TAG_RULE"
        ? []
        : v.manualListings.map(({ listingId }, sortOrder) => ({ listingId, sortOrder })),
  };
}
