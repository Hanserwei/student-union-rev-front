import type { components } from "@student-union/api-client";
import { Link } from "@tanstack/react-router";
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
      <CoverImage
        src={activity.coverUrl}
        className="aspect-square w-full rounded-lg sm:aspect-video"
      />
      <div className="grid min-w-0 gap-1.5">
        <h2 className="line-clamp-2 wrap-anywhere text-base font-semibold leading-snug">{title}</h2>
        {activity.summary && (
          <p className="line-clamp-2 wrap-anywhere text-sm text-muted-foreground">
            {activity.summary}
          </p>
        )}
        <ActivityWindow {...activity} />
      </div>
    </>
  );
  const layout =
    "grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-[8rem_minmax(0,1fr)]";
  if (!activity.id) return <article className={layout}>{content}</article>;
  return (
    <Link
      to="/me/activities/$activityId"
      params={{ activityId: activity.id }}
      aria-label={title}
      className={`${layout} active:bg-muted focus-visible:outline-2 focus-visible:outline-ring`}
    >
      {content}
    </Link>
  );
}
