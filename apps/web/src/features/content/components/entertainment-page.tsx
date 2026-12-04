import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { ArticleBody } from "../../../lib/article-body";
import { useCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { MediaGallery } from "../../../lib/media-gallery";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { entertainmentOptions } from "../api/content";
import { categoryLabels } from "../schemas/discover";
import { ExternalLinks } from "./external-links";
import { PostMeta } from "./post-meta";

const route = getRouteApi("/entertainments/$id");

export function EntertainmentPage(): ReactElement {
  const { id } = route.useParams();
  const result = useQuery(entertainmentOptions(useCityCode(), id));
  if (result.isPending) return <ReaderSkeleton />;
  if (result.isError)
    return <QueryError error={result.error} retry={() => void result.refetch()} />;
  const post = result.data;
  return (
    <article className="grid min-w-0 gap-4 rounded-xl border border-border bg-card p-4">
      <header className="grid gap-2">
        <h1 className="wrap-anywhere text-base font-semibold leading-snug">{post.title}</h1>
        <PostMeta
          label={post.category && categoryLabels[post.category]}
          publishedAt={post.publishedAt}
        />
      </header>
      {post.coverUrl && (
        <CoverImage src={post.coverUrl} className="aspect-video w-full rounded-lg" />
      )}
      {post.summary && (
        <p className="wrap-anywhere border-s-2 border-primary/40 ps-3 text-sm leading-relaxed text-muted-foreground">
          {post.summary}
        </p>
      )}
      {post.body && <ArticleBody>{post.body}</ArticleBody>}
      {!!post.media?.length && <MediaGallery media={post.media} title={post.title ?? "娱乐图集"} />}
      <ExternalLinks links={post.externalLinks ?? []} />
    </article>
  );
}
