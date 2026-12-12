import type { components } from "@student-union/api-client";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Tickets } from "lucide-react";
import type { ReactElement } from "react";
import { CoverImage } from "../../../lib/cover-image";
import { ActivityWindow } from "./activity-window";

export function ActivityCard({
  activity,
}: {
  activity: components["schemas"]["ActivityCard"];
}): ReactElement {
  const title = activity.title ?? "活动详情";
  const content = (
    <>
      {activity.coverUrl && (
        <CoverImage
          src={activity.coverUrl}
          backdrop="rose"
          className="aspect-[5/2] w-full rounded-xl"
        />
      )}
      <div className="grid min-w-0 gap-2.5">
        <div className="flex items-center gap-3">
          {!activity.coverUrl && (
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground">
              <Tickets aria-hidden size={21} />
            </span>
          )}
          <h2 className="line-clamp-2 min-w-0 flex-1 text-base font-semibold leading-snug wrap-anywhere">
            {title}
          </h2>
          {activity.id && (
            <span className="inline-flex min-h-11 items-center gap-1 rounded-full bg-surface-subtle px-3 text-xs font-medium text-primary group-hover:bg-primary-soft">
              查看详情
              <ArrowRight size={14} aria-hidden />
            </span>
          )}
        </div>
        {activity.summary && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground wrap-anywhere">
            {activity.summary}
          </p>
        )}
        <ActivityWindow {...activity} />
      </div>
    </>
  );
  const layout = "group grid min-w-0 gap-3 rounded-xl";
  if (!activity.id) return <article className={layout}>{content}</article>;
  return (
    <Link
      to="/me/activities/$activityId"
      params={{ activityId: activity.id }}
      aria-label={title}
      className={`${layout} motion-safe:transition-transform motion-safe:active:scale-[0.98]`}
    >
      {content}
    </Link>
  );
}
