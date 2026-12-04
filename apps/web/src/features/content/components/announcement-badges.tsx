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
      {pinned && (
        <Badge className="bg-warning/15 text-[11px] leading-none text-warning">置顶</Badge>
      )}
      {isNew && (
        <Badge className="bg-accent text-[11px] leading-none text-accent-foreground">新发布</Badge>
      )}
    </div>
  );
}
