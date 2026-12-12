import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Badge } from "@student-union/ui";
import { CalendarDays } from "lucide-react";
import type { ReactElement } from "react";

export function ActivityWindow({
  startsAt,
  endsAt,
}: Pick<components["schemas"]["ActivityCard"], "startsAt" | "endsAt">): ReactElement | null {
  if (!startsAt && !endsAt) return null;
  // 列表与详情仅返回服务端 [startsAt, endsAt) 内的活动，避免用设备时钟二次判断资格。
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground tabular-nums">
      <Badge variant="success" className="gap-1.5 px-2.5 py-1.5">
        <CalendarDays size={13} aria-hidden />
        进行中
      </Badge>
      <p className="flex flex-wrap gap-x-1.5 gap-y-1">
        <span className="sr-only">活动有效期</span>
        {startsAt && (
          <time dateTime={startsAt}>{formatLocal(startsAt, undefined, "yyyy-MM-dd HH:mm")}</time>
        )}
        {endsAt && (
          <span className="inline-flex gap-1.5">
            {startsAt ? "至" : "截止"}
            <time dateTime={endsAt}>{formatLocal(endsAt, undefined, "yyyy-MM-dd HH:mm")}</time>
          </span>
        )}
      </p>
    </div>
  );
}
