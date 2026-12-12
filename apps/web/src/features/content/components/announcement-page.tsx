import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ChevronRight, FolderOpen } from "lucide-react";
import type { ReactElement } from "react";
import { ArticleBody } from "../../../lib/article-body";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { announcementOptions } from "../api/content";
import { ExternalLinks } from "./external-links";
import { PostHeader } from "./post-header";

const route = getRouteApi("/announcements/$id");
export function AnnouncementPage(): ReactElement {
  const { id } = route.useParams();
  const result = useQuery(announcementOptions(useCityCode(), id));
  if (result.isPending) return <ReaderSkeleton variant="article" />;
  if (result.isError)
    return <QueryError error={result.error} retry={() => void result.refetch()} />;
  const post = result.data;
  return (
    <article className="grid min-w-0 gap-6 px-1 sm:px-0">
      <PostHeader post={post} />
      {post.body && <ArticleBody>{post.body}</ArticleBody>}
      <ExternalLinks links={post.externalLinks ?? []} />
      {!!post.referencedListingCodes?.length && (
        <section className="grid gap-3 sm:grid-cols-2">
          <h2 className="text-base font-semibold sm:col-span-2">关联档案</h2>
          {post.referencedListingCodes.map((code) => (
            <Link
              key={code}
              to="/listings/$displayCode"
              params={{ displayCode: code }}
              className="flex min-h-16 min-w-0 items-center gap-3 rounded-2xl bg-surface-subtle px-4 py-3 hover:bg-muted active:bg-accent motion-safe:transition-transform motion-safe:active:scale-[0.98]"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-soft-foreground">
                <FolderOpen size={19} aria-hidden />
              </span>
              <span className="truncate font-mono text-sm font-semibold tabular-nums">{code}</span>
              <ChevronRight
                size={16}
                aria-hidden
                className="ml-auto shrink-0 text-muted-foreground"
              />
            </Link>
          ))}
        </section>
      )}
    </article>
  );
}
