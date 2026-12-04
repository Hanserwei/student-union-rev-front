import type { components } from "@student-union/api-client";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { CoverImage } from "../../../lib/cover-image";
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
  return (
    <Link
      to="/entertainments/$id"
      params={{ id: post.id }}
      className={`flex overflow-hidden rounded-xl border border-border bg-card transition-colors active:bg-accent ${featured ? "w-64 shrink-0 snap-start flex-col" : "min-w-0 items-center gap-3 p-3"}`}
    >
      {(featured || post.coverUrl) && (
        <CoverImage
          src={post.coverUrl}
          className={featured ? "aspect-[2/1] w-full" : "size-16 rounded-lg"}
        />
      )}
      <div className={`grid min-w-0 gap-1.5 ${featured ? "p-3" : ""}`}>
        <h3 className="line-clamp-2 text-base font-semibold leading-snug">{post.title}</h3>
        {post.summary && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {post.summary}
          </p>
        )}
        <PostMeta
          label={post.category && categoryLabels[post.category]}
          publishedAt={post.publishedAt}
        />
      </div>
    </Link>
  );
}
