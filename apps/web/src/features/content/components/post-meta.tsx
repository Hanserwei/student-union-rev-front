import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Badge } from "@student-union/ui";
import { CalendarDays } from "lucide-react";
import type { ReactElement } from "react";
import { categoryLabels } from "../schemas/discover";

type Announcement = components["schemas"]["AnnouncementCard"];
const announcementLabels = {
  OFFICIAL: "官方公告",
  NEWCOMER: "新人指南",
  WEEKLY_REPORT: "每周报告",
} satisfies Record<NonNullable<Announcement["category"]>, string>;

export function PostMeta({
  post,
}: {
  post: Announcement | components["schemas"]["EntertainmentCard"];
}): ReactElement {
  const label =
    "pinned" in post
      ? post.category && announcementLabels[post.category]
      : post.category && categoryLabels[post.category];

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground empty:hidden">
      {label && <Badge variant="secondary">{label}</Badge>}
      {"sourceName" in post && post.sourceName && (
        <span className="truncate">{post.sourceName}</span>
      )}
      {post.publishedAt && (
        <time dateTime={post.publishedAt} className="inline-flex items-center gap-1 tabular-nums">
          <CalendarDays size={13} aria-hidden />
          {formatLocal(post.publishedAt, undefined, "yyyy-MM-dd")}
        </time>
      )}
    </div>
  );
}
