import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
import type { ReactElement } from "react";
import { AlbumCover } from "../../../lib/album-cover";
import { AnnouncementBadges } from "./announcement-badges";
import { PostMeta } from "./post-meta";

type Post =
  | components["schemas"]["AnnouncementDetail"]
  | components["schemas"]["EntertainmentDetail"];

export function PostHeader({ post }: { post: Post }): ReactElement {
  return (
    <header className="grid min-w-0 justify-items-start gap-3 wrap-anywhere">
      {"pinned" in post ? (
        <AnnouncementBadges pinned={post.pinned} isNew={post.isNew} />
      ) : (
        post.featured && <Badge variant="info">精选</Badge>
      )}
      <h1 className="text-base font-semibold leading-snug tracking-tight md:text-xl">
        {post.title}
      </h1>
      <PostMeta post={post} />
      {post.coverUrl && (
        <AlbumCover
          src={post.coverUrl}
          variant={"pinned" in post ? 0 : 2}
          className="mt-2 aspect-video w-full rounded-2xl"
        />
      )}
      {post.summary?.trim() && (
        <p className="mt-1 text-[15px] font-medium leading-relaxed text-muted-foreground">
          {post.summary}
        </p>
      )}
    </header>
  );
}
