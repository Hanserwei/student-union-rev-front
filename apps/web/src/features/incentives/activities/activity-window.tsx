import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { CalendarDays } from "lucide-react";
import type { ReactElement } from "react";

export function ActivityWindow({
  startsAt,
  endsAt,
}: Pick<components["schemas"]["ActivityCard"], "startsAt" | "endsAt">): ReactElement | null {
  if (!startsAt && !endsAt) return null;
  // 活动的 [startsAt, endsAt) 由服务端判定；这里仅将两个绝对时间转换到会员的本地时区。
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
      <CalendarDays size={14} aria-hidden />
      <span className="sr-only">活动有效期</span>
      {startsAt && (
        <time dateTime={startsAt}>{formatLocal(startsAt, undefined, "yyyy-MM-dd HH:mm")}</time>
      )}
      {endsAt && (
        <>
          <span>至</span>
          <time dateTime={endsAt}>{formatLocal(endsAt, undefined, "yyyy-MM-dd HH:mm")}</time>
        </>
      )}
    </p>
  );
}
