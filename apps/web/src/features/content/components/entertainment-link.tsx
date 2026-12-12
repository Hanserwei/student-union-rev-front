import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { ReactElement } from "react";
import { AlbumCover } from "../../../lib/album-cover";
import { categoryLabels } from "../schemas/discover";
import { PostMeta } from "./post-meta";

export function EntertainmentLink({
  post,
  featured = false,
}: {
  post: components["schemas"]["EntertainmentCard"];
  featured?: boolean;
}): ReactElement | null {
  if (!post.id || !post.title) return null;
  if (featured)
    return (
      <Link
        to="/entertainments/$id"
        params={{ id: post.id }}
        className="group relative isolate flex min-h-52 w-[86%] shrink-0 snap-start flex-col justify-between gap-8 overflow-hidden rounded-2xl bg-muted p-4 text-media-scrim-foreground only:w-full focus-visible:-outline-offset-2 motion-safe:transition-transform motion-safe:active:scale-[0.98] sm:min-h-60 sm:w-96 sm:p-5"
      >
        <div className="absolute inset-0 -z-10">
          <AlbumCover
            src={post.coverUrl}
            variant={2}
            className="size-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]"
          />
          <div className="absolute inset-0 bg-linear-to-t from-media-scrim/90 via-media-scrim/65 via-45% to-transparent to-90%" />
        </div>
        <div className="flex items-center gap-2 text-xs">
          {post.category && (
            <span className="rounded-full bg-media-scrim/70 px-2.5 py-1 font-medium backdrop-blur-md">
              {categoryLabels[post.category]}
            </span>
          )}
          {post.publishedAt && (
            <time
              dateTime={post.publishedAt}
              className="rounded-full bg-media-scrim/70 px-2.5 py-1 tabular-nums backdrop-blur-md"
            >
              {formatLocal(post.publishedAt, undefined, "yyyy-MM-dd")}
            </time>
          )}
          <span className="ml-auto grid size-8 place-items-center rounded-full bg-media-scrim/70 backdrop-blur-md">
            <ArrowUpRight size={17} aria-hidden />
          </span>
        </div>
        <div className="grid min-w-0 gap-1.5 wrap-anywhere">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug sm:text-lg">
            {post.title}
          </h3>
          {post.summary && <p className="line-clamp-1 text-sm">{post.summary}</p>}
        </div>
      </Link>
    );
  return (
    <Link
      to="/entertainments/$id"
      params={{ id: post.id }}
      className="-mx-4 flex min-h-14 min-w-0 items-center justify-between gap-3 rounded-2xl px-4 py-4 hover:bg-muted active:bg-accent motion-safe:transition-colors"
    >
      <div className="grid min-w-0 gap-2 wrap-anywhere">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug">{post.title}</h3>
        {post.summary && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {post.summary}
          </p>
        )}
        <PostMeta post={post} />
      </div>
      {post.coverUrl && (
        <AlbumCover src={post.coverUrl} variant={1} className="size-20 rounded-xl sm:size-24" />
      )}
    </Link>
  );
}
