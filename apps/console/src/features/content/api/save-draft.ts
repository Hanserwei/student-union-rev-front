import type { components } from "@student-union/api-client";
import { adminClient } from "../../../lib/clients";
import type { DraftValues } from "../schemas/draft";
import { announcementCategory, type ContentKind, entertainmentCategory } from "../schemas/kinds";
import { utcIso } from "../schemas/time";

type Schema = components["schemas"];
type Revision = Schema["ContentRevision"];
const lines = (value: string): string[] =>
  value
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
const links = (value: DraftValues["links"]) =>
  value.map(({ label, url }) => ({ label: label.trim(), url }));
export async function saveDraft(
  kind: ContentKind,
  values: DraftValues,
  existing?: { id: string; version: number },
): Promise<Revision> {
  const params = { path: { id: existing?.id ?? "" } };
  let result: { data?: Revision };
  switch (kind) {
    case "notices": {
      const body = {
        cityCode: values.cityCode || null,
        title: values.title,
        summary: values.summary,
        content: values.content,
        sortOrder: Number(values.sortOrder),
        startsAt: utcIso(values.startsAt),
        endsAt: values.endsAt ? utcIso(values.endsAt) : null,
        links: links(values.links),
        ...(!existing && { enabled: values.enabled }),
      } satisfies Schema["NoticeDraft"];
      result = existing
        ? await adminClient.fetch.PUT("/api/v1/admin/content/notices/{id}", {
            params,
            body: { ...body, expectedVersion: existing.version },
          })
        : await adminClient.fetch.POST("/api/v1/admin/content/notices", { body });
      break;
    }
    case "announcements": {
      const body = {
        cityCode: values.cityCode || null,
        title: values.title,
        summary: values.summary,
        body: values.body,
        category: announcementCategory.parse(values.category),
        coverUrl: values.coverUrl || null,
        thumbnailUrl: values.thumbnailUrl || null,
        sourceName: values.sourceName,
        sourceAvatarUrl: values.sourceAvatarUrl || null,
        pinned: values.pinned,
        pinOrder: Number(values.pinOrder),
        externalLinks: links(values.externalLinks),
        topics: lines(values.topics),
        referencedListingCodes: lines(values.referencedListingCodes),
      } satisfies Schema["AnnouncementDraft"];
      result = existing
        ? await adminClient.fetch.PUT("/api/v1/admin/content/announcements/{id}", {
            params,
            body: { ...body, expectedVersion: existing.version },
          })
        : await adminClient.fetch.POST("/api/v1/admin/content/announcements", { body });
      break;
    }
    case "entertainments": {
      const body = {
        cityCode: values.cityCode,
        title: values.title,
        summary: values.summary,
        body: values.body,
        featured: values.featured,
        category: entertainmentCategory.parse(values.category),
        coverUrl: values.coverUrl || null,
        externalLinks: links(values.externalLinks),
        media: values.media.map(({ mediaType, url, thumbnailUrl }) => ({
          mediaType,
          url,
          thumbnailUrl: thumbnailUrl || null,
        })),
      } satisfies Schema["EntertainmentDraft"];
      result = existing
        ? await adminClient.fetch.PUT("/api/v1/admin/content/entertainments/{id}", {
            params,
            body: { ...body, expectedVersion: existing.version },
          })
        : await adminClient.fetch.POST("/api/v1/admin/content/entertainments", { body });
      break;
    }
    case "faqs": {
      const body = {
        cityCode: values.cityCode || null,
        question: values.question,
        answer: values.answer,
        category: values.category || null,
        sortOrder: Number(values.sortOrder),
        keywords: lines(values.keywords),
      } satisfies Schema["FaqDraft"];
      result = existing
        ? await adminClient.fetch.PUT("/api/v1/admin/content/faqs/{id}", {
            params,
            body: { ...body, expectedVersion: existing.version },
          })
        : await adminClient.fetch.POST("/api/v1/admin/content/faqs", { body });
    }
  }
  if (!result.data) throw new Error("未收到保存回执，请刷新内容列表。");
  return result.data;
}
