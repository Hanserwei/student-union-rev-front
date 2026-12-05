import { z } from "zod";
import { publicMediaUrl, publicUrl } from "../../../lib/catalog-validation";
import { position } from "../../../lib/forms/position";
import { announcementCategory, type ContentKind, entertainmentCategory } from "./kinds";
import { utcInput, utcIso } from "./time";

const text = z.string(),
  required = text.refine((v) => Boolean(v.trim()), "请填写此项");
const optionalUrl = publicUrl.or(z.literal(""));
const optionalMediaUrl = publicMediaUrl.or(z.literal(""));
const link = z.object({ key: text, label: required, url: publicUrl });
const media = z.object({
  key: text,
  mediaType: z.enum(["IMAGE", "VIDEO"]),
  url: publicMediaUrl,
  thumbnailUrl: optionalMediaUrl,
});
export function draftSchema(kind: ContentKind) {
  const faq = kind === "faqs",
    notice = kind === "notices",
    announcement = kind === "announcements";
  return z
    .object({
      cityCode: kind === "entertainments" ? text.trim().min(1, "请选择所属城市") : text,
      title: faq ? text : required,
      summary: faq ? text : required,
      body: faq || notice ? text : required,
      question: faq ? required : text,
      answer: faq ? required : text,
      content: notice ? required : text,
      category: announcement
        ? announcementCategory
        : kind === "entertainments"
          ? entertainmentCategory
          : text,
      coverUrl: optionalMediaUrl,
      thumbnailUrl: optionalMediaUrl,
      sourceName: announcement ? required : text,
      sourceAvatarUrl: optionalUrl,
      pinOrder: position,
      sortOrder: position,
      enabled: z.boolean(),
      pinned: z.boolean(),
      featured: z.boolean(),
      topics: text,
      keywords: text,
      referencedListingCodes: text,
      links: z.array(link),
      externalLinks: z.array(link),
      media: z.array(media),
      startsAt: notice ? utcInput : text,
      endsAt: utcInput.or(z.literal("")),
    })
    .superRefine((v, ctx) => {
      if (
        notice &&
        v.endsAt &&
        utcInput.safeParse(v.startsAt).success &&
        utcInput.safeParse(v.endsAt).success &&
        utcIso(v.endsAt) <= utcIso(v.startsAt)
      ) {
        ctx.addIssue({ code: "custom", path: ["endsAt"], message: "结束时间必须晚于开始时间" });
      }
    });
}
export type DraftValues = z.input<ReturnType<typeof draftSchema>>;
