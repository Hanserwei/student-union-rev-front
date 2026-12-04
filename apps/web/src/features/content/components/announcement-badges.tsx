import { Badge } from "@student-union/ui";
import type { ReactElement } from "react";

export function AnnouncementBadges({
  pinned,
  isNew,
}: {
  pinned: boolean;
  isNew: boolean;
}): ReactElement | null {
  if (!pinned && !isNew) return null;
  return (
    <div className="flex gap-1.5">
      {pinned && <Badge variant="warning">置顶</Badge>}
      {isNew && <Badge variant="info">新发布</Badge>}
    </div>
  );
}
