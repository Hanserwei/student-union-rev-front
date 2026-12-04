import type { components } from "@student-union/api-client";
import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { cityFixture, operationsServer } from "./operations-server";

type Schema = components["schemas"];
export const id = "1d78f70a-428a-40ad-8fb9-ebacae1cbcab";
export const notice = {
  id,
  title: "系统检修",
  summary: "检修提示",
  content: "维护说明",
  enabled: true,
  version: 2,
  sortOrder: 0,
  startsAt: "2026-03-01T00:00:00Z",
} satisfies Schema["AdminNotice"];
export const announcement = {
  id,
  cityCode: "cd",
  title: "夏季安排",
  category: "OFFICIAL",
  summary: "服务提示",
  body: "稿件正文",
  sourceName: "编辑部",
  pinned: false,
  pinOrder: 2,
  version: 3,
  publishStatus: "DRAFT",
} satisfies Schema["AdminAnnouncementDetail"];
export const faq = {
  id,
  question: "如何更改资料？",
  answer: "在会员中心操作。",
  sortOrder: 1,
  version: 3,
  publishStatus: "DRAFT",
} satisfies Schema["AdminFaq"];
const stats = {
  activeNotices: 1,
  draftAnnouncements: 1,
  publishedAnnouncements: 0,
  publishedEntertainments: 0,
  publishedFaqs: 0,
} satisfies Schema["AdminContentStats"];
export function contentServer(): ReturnType<typeof operationsServer> {
  const server = operationsServer();
  beforeEach(() =>
    server.use(
      http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([cityFixture])),
      http.get("*/api/v1/admin/content/stats", () => HttpResponse.json(stats)),
      http.get("*/api/v1/admin/content/announcements", () =>
        HttpResponse.json({ items: [announcement], totalElements: 1 }),
      ),
      http.get("*/api/v1/admin/content/announcements/:id", () => HttpResponse.json(announcement)),
      http.get("*/api/v1/admin/content/notices", () =>
        HttpResponse.json({ items: [notice], totalElements: 1 }),
      ),
      http.get("*/api/v1/admin/content/faqs", () =>
        HttpResponse.json({ items: [faq], totalElements: 1 }),
      ),
    ),
  );
  return server;
}
