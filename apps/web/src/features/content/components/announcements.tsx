import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { announcementsOptions } from "../api/content";
import { AnnouncementBadges } from "./announcement-badges";
import { PostMeta } from "./post-meta";

const route = getRouteApi("/discover");

export function Announcements(): ReactElement {
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const result = useQuery(announcementsOptions(useCityCode(), page, size));
  if (result.isPending) return <ReaderSkeleton />;
  if (result.isError)
    return <QueryError error={result.error} retry={() => void result.refetch()} />;
  const rows = result.data.items?.filter((i) => i.id && i.title) ?? [];
  return (
    <div className="grid gap-3">
      {rows.length ? (
        rows.map(
          (post) =>
            post.id && (
              <Link
                key={post.id}
                to="/announcements/$id"
                params={{ id: post.id }}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors active:bg-accent"
              >
                <div className="grid min-w-0 gap-1.5">
                  <AnnouncementBadges pinned={post.pinned} isNew={post.isNew} />
                  <h2 className="line-clamp-2 text-base font-semibold leading-snug">
                    {post.title}
                  </h2>
                  {post.summary && (
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {post.summary}
                    </p>
                  )}
                  <PostMeta label={post.sourceName} publishedAt={post.publishedAt} />
                </div>
                {post.thumbnailUrl && (
                  <CoverImage src={post.thumbnailUrl} className="size-16 rounded-lg" />
                )}
              </Link>
            ),
        )
      ) : (
        <BrowseEmpty title="本页暂无公告">
          <Link
            to="/discover"
            search={{ tab: "faqs" }}
            className="inline-flex min-h-11 items-center text-sm text-primary"
          >
            查看常见问答
          </Link>
        </BrowseEmpty>
      )}
      <Pagination
        page={page}
        size={size}
        total={result.data.totalElements ?? 0}
        onPage={(next) => void navigate({ search: (prev) => ({ ...prev, page: next }) })}
      />
    </div>
  );
}
