import { Badge } from "@student-union/ui";
import { Pin } from "lucide-react";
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
        <Badge variant="warning">
          <Pin size={12} aria-hidden />
          置顶
        </Badge>
      )}
      {isNew && (
        <Badge variant="info" className="font-semibold">
          <span aria-hidden>New</span>
          <span className="sr-only">新发布</span>
        </Badge>
      )}
    </div>
  );
}
