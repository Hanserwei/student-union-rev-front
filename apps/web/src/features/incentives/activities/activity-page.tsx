import { ApiProblemError } from "@student-union/api-client";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { ArticleBody } from "../../../lib/article-body";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { CoverImage } from "../../../lib/cover-image";
import { useMemberKey } from "../../../lib/member-api";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { ActivityWindow } from "./activity-window";
import { activityOptions } from "./queries";

const route = getRouteApi("/me_/activities/$activityId");

export function ActivityPage(): ReactElement {
  const { activityId } = route.useParams();
  const activity = useQuery(activityOptions(useMemberKey(), activityId));
  if (activity.isPending) return <ReaderSkeleton />;
  if (activity.isError) {
    if (activity.error instanceof ApiProblemError && activity.error.status === 404) {
      return (
        <BrowseEmpty title="活动不在有效期内或已下架">
          <Link
            to="/me/activities"
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground active:brightness-90"
          >
            返回活动列表
          </Link>
        </BrowseEmpty>
      );
    }
    return <QueryError error={activity.error} retry={() => void activity.refetch()} />;
  }
  const { title, coverUrl, summary, body } = activity.data;
  return (
    <article className="grid min-w-0 gap-5">
      {coverUrl && (
        <CoverImage src={coverUrl} className="aspect-video w-full rounded-xl" backdrop="rose" />
      )}
      <header className="grid gap-2">
        <h1 className="wrap-anywhere text-base font-semibold leading-snug">
          {title ?? "活动详情"}
        </h1>
        <ActivityWindow {...activity.data} />
      </header>
      {summary && (
        <p className="rounded-2xl bg-surface-subtle p-4 text-sm leading-relaxed text-secondary-foreground wrap-anywhere">
          {summary}
        </p>
      )}
      {body && <ArticleBody>{body}</ArticleBody>}
    </article>
  );
}
