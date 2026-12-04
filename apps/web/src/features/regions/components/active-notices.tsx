import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { noticesOptions } from "../api/regions";
import { NoticeBar } from "./notice-bar";

export function ActiveNotices(): ReactElement | null {
  const city = useCityCode();
  const notices = useQuery({
    ...noticesOptions(city),
    // 生效窗口为 [startsAt, endsAt)。到达最近的截止时刻时，提前向服务端确认当前投影。
    refetchInterval: (query) => {
      const now = Date.now();
      return (query.state.data ?? []).reduce((delay, item) => {
        const remaining = item.endsAt ? Date.parse(item.endsAt) - now : 0;
        return remaining > 0 ? Math.min(delay, remaining) : delay;
      }, 60_000);
    },
  });
  if (notices.isPending) return <Skeleton className="h-11 w-full" />;
  if (notices.isError)
    return <QueryError error={notices.error} retry={() => void notices.refetch()} />;
  if (!notices.data.length) return null;
  return (
    <div className="grid gap-2 empty:hidden">
      {notices.data.map((notice) => {
        if (notice.endsAt && Date.parse(notice.endsAt) <= Date.now()) return null;
        const key = JSON.stringify([city ?? null, notice.id ?? notice.title, notice.startsAt]);
        return <NoticeBar key={key} storageKey={`su.web.notice.${key}`} notice={notice} />;
      })}
    </div>
  );
}
