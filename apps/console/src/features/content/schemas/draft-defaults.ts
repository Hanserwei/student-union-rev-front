import type { components } from "@student-union/api-client";
import type { DraftValues } from "./draft";
import { utcValue } from "./time";

type Schema = components["schemas"];
export type ContentDetail =
  | Schema["AdminNotice"]
  | Schema["AdminAnnouncementDetail"]
  | Schema["AdminEntertainmentDetail"]
  | Schema["AdminFaq"];
function links(values: Schema["LinkView"][] | undefined): DraftValues["links"] {
  return (values ?? []).map((v) => ({
    key: crypto.randomUUID(),
    label: v.label ?? "",
    url: v.url ?? "",
  }));
}
export function draftDefaults(detail?: ContentDetail): DraftValues {
  const values: DraftValues = {
    cityCode: detail?.cityCode ?? "",
    title: "",
    summary: "",
    category: "",
    body: "",
    content: "",
    question: "",
    answer: "",
    sourceName: "",
    coverUrl: "",
    thumbnailUrl: "",
    sourceAvatarUrl: "",
    pinned: false,
    pinOrder: "0",
    featured: false,
    enabled: false,
    sortOrder: "0",
    links: [],
    externalLinks: [],
    media: [],
    keywords: "",
    topics: "",
    referencedListingCodes: "",
    startsAt: "",
    endsAt: "",
  };
  if (!detail) return values;
  if ("enabled" in detail)
    return {
      ...values,
      title: detail.title ?? "",
      summary: detail.summary ?? "",
      content: detail.content ?? "",
      startsAt: utcValue(detail.startsAt),
      endsAt: utcValue(detail.endsAt),
      sortOrder: String(detail.sortOrder),
      links: links(detail.links),
      enabled: detail.enabled,
    };
  if ("pinOrder" in detail)
    return {
      ...values,
      title: detail.title ?? "",
      summary: detail.summary ?? "",
      category: detail.category ?? "",
      body: detail.body ?? "",
      sourceName: detail.sourceName ?? "",
      sourceAvatarUrl: detail.sourceAvatarUrl ?? "",
      coverUrl: detail.coverUrl ?? "",
      thumbnailUrl: detail.thumbnailUrl ?? "",
      pinned: detail.pinned,
      pinOrder: String(detail.pinOrder),
      topics: detail.topics?.join("\n") ?? "",
      referencedListingCodes: detail.referencedListingCodes?.join("\n") ?? "",
      externalLinks: links(detail.externalLinks),
    };
  if ("featured" in detail)
    return {
      ...values,
      title: detail.title ?? "",
      summary: detail.summary ?? "",
      category: detail.category ?? "",
      body: detail.body ?? "",
      coverUrl: detail.coverUrl ?? "",
      featured: detail.featured,
      externalLinks: links(detail.externalLinks),
      media: (detail.media ?? []).map((m) => ({
        key: crypto.randomUUID(),
        mediaType: m.mediaType ?? "IMAGE",
        url: m.url ?? "",
        thumbnailUrl: m.thumbnailUrl ?? "",
      })),
    };
  return {
    ...values,
    question: detail.question ?? "",
    answer: detail.answer ?? "",
    category: detail.category ?? "",
    sortOrder: String(detail.sortOrder),
    keywords: detail.keywords?.join("\n") ?? "",
  };
}
