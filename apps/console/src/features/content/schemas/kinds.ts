import type { components } from "@student-union/api-client";
import { z } from "zod";

type Schemas = components["schemas"];
export const contentLabels = {
  notices: "通知条",
  announcements: "公告",
  entertainments: "娱乐文章",
  faqs: "FAQ",
} as const;
export type ContentKind = keyof typeof contentLabels;
export const announcementLabels = {
  OFFICIAL: "官方公告",
  NEWCOMER: "新人指南",
  WEEKLY_REPORT: "每周报告",
} satisfies Record<Schemas["AnnouncementDraft"]["category"], string>;
export const entertainmentLabels = {
  ZHUALONGJIN: "抓龙筋",
  BANTAO: "半套",
  SILICONE_DOLL: "硅胶娃娃",
  PRIVATE_CINEMA: "私人影院",
  VPN: "VPN",
  OUTCALL: "上门",
} satisfies Record<Schemas["EntertainmentDraft"]["category"], string>;
export const announcementCategory = z.enum(
  Object.keys(announcementLabels) as (keyof typeof announcementLabels)[],
  { error: "请选择公告分类" },
);
export const entertainmentCategory = z.enum(
  Object.keys(entertainmentLabels) as (keyof typeof entertainmentLabels)[],
  { error: "请选择娱乐分类" },
);
export const listPath = (kind: ContentKind) => `/admin/content/${kind}` as const;
export const editPath = (kind: ContentKind) => `/admin/content/${kind}/$id` as const;
export const newPath = (kind: ContentKind) => `/admin/content/${kind}/new` as const;
