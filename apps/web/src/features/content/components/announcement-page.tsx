import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { ReactElement } from "react";
import { ArticleBody } from "../../../lib/article-body";
import { useCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { announcementOptions } from "../api/content";
import { AnnouncementBadges } from "./announcement-badges";
import { ExternalLinks } from "./external-links";
import { PostMeta } from "./post-meta";

const route = getRouteApi("/announcements/$id");
export function AnnouncementPage(): ReactElement {
  const { id } = route.useParams();
  const result = useQuery(announcementOptions(useCityCode(), id));
  if (result.isPending) return <ReaderSkeleton />;
  if (result.isError)
    return <QueryError error={result.error} retry={() => void result.refetch()} />;
  const post = result.data;
  return (
    <article className="grid min-w-0 gap-4 rounded-xl border border-border bg-card p-4">
      <header className="grid gap-2">
        <AnnouncementBadges pinned={post.pinned} isNew={post.isNew} />
        <h1 className="wrap-anywhere text-base font-semibold leading-snug">{post.title}</h1>
        <PostMeta label={post.sourceName} publishedAt={post.publishedAt} />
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
      <ExternalLinks links={post.externalLinks ?? []} />
      {!!post.referencedListingCodes?.length && (
        <section className="grid gap-2">
          <h2 className="text-sm font-semibold">关联档案</h2>
          {post.referencedListingCodes.map((code) => (
            <Link
              key={code}
              to="/listings/$displayCode"
              params={{ displayCode: code }}
              className="flex min-h-11 items-center justify-between rounded-lg bg-muted px-3 text-primary active:bg-accent"
            >
              <span className="truncate font-mono text-sm tabular-nums">{code}</span>
              <ArrowUpRight size={16} aria-hidden />
            </Link>
          ))}
        </section>
      )}
    </article>
  );
}
