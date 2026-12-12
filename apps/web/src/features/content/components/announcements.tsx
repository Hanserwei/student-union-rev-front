import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { AlbumCover } from "../../../lib/album-cover";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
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
        <ul className="min-w-0 divide-y divide-border/60 rounded-2xl bg-surface-subtle px-4">
          {rows.map(
            (post) =>
              post.id && (
                <li key={post.id}>
                  <Link
                    to="/announcements/$id"
                    params={{ id: post.id }}
                    className="-mx-4 flex min-h-14 items-center justify-between gap-3 rounded-2xl px-4 py-4 wrap-anywhere hover:bg-muted active:bg-accent motion-safe:transition-colors"
                  >
                    <div className="grid min-w-0 gap-2">
                      <AnnouncementBadges pinned={post.pinned} isNew={post.isNew} />
                      <h2 className="line-clamp-2 text-base font-semibold leading-snug">
                        {post.title}
                      </h2>
                      {post.summary && (
                        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {post.summary}
                        </p>
                      )}
                      <PostMeta post={post} />
                    </div>
                    {post.thumbnailUrl && (
                      <AlbumCover
                        src={post.thumbnailUrl}
                        variant={post.category === "NEWCOMER" ? 1 : 0}
                        className="size-20 rounded-xl sm:size-24"
                      />
                    )}
                  </Link>
                </li>
              ),
          )}
        </ul>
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
