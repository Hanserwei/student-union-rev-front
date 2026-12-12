import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { ArticleBody } from "../../../lib/article-body";
import { useCityCode } from "../../../lib/city";
import { MediaGallery } from "../../../lib/media-gallery";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { entertainmentOptions } from "../api/content";
import { ExternalLinks } from "./external-links";
import { PostHeader } from "./post-header";

const route = getRouteApi("/entertainments/$id");

export function EntertainmentPage(): ReactElement {
  const { id } = route.useParams();
  const result = useQuery(entertainmentOptions(useCityCode(), id));
  if (result.isPending) return <ReaderSkeleton variant="article" />;
  if (result.isError)
    return <QueryError error={result.error} retry={() => void result.refetch()} />;
  const post = result.data;
  return (
    <article className="grid min-w-0 gap-6 px-1 sm:px-0">
      <PostHeader post={post} />
      {post.body && <ArticleBody>{post.body}</ArticleBody>}
      {!!post.media?.length && <MediaGallery media={post.media} title={post.title ?? "娱乐图集"} />}
      <ExternalLinks links={post.externalLinks ?? []} />
    </article>
  );
}
