import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { entertainmentsOptions } from "../api/content";
import { categoryLabels } from "../schemas/discover";
import { CategoryChip } from "./category-chip";
import { EntertainmentLink } from "./entertainment-link";

const route = getRouteApi("/discover");

export function Entertainments(): ReactElement {
  const { category, page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const result = useQuery(entertainmentsOptions(useCityCode(), category, page, size));
  if (result.isPending) return <ReaderSkeleton />;
  if (result.isError)
    return <QueryError error={result.error} retry={() => void result.refetch()} />;
  const { categories = [], featured = [], posts } = result.data;
  const select = (next: keyof typeof categoryLabels): void => {
    void navigate({ search: (prev) => ({ ...prev, category: next, page: 0 }) });
  };
  return (
    <div className="grid min-w-0 gap-5">
      <fieldset
        aria-label="娱乐分类"
        className="scrollbar-none flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain"
      >
        <CategoryChip selected={category === "ALL"} label="全部" onSelect={() => select("ALL")} />
        {categories.map((item) => (
          <CategoryChip
            key={item}
            selected={category === item}
            label={categoryLabels[item]}
            onSelect={() => select(item)}
          />
        ))}
      </fieldset>
      {featured.length > 0 && (
        <section className="grid min-w-0 gap-2">
          <h2 className="text-base font-semibold">精选</h2>
          <div className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth max-md:scrollbar-none md:scrollbar-thin">
            {featured.map((post) => (
              <EntertainmentLink key={post.id} post={post} featured />
            ))}
          </div>
        </section>
      )}
      <section className="grid min-w-0 gap-2">
        <h2 className="text-base font-semibold">全部文章</h2>
        {posts?.items?.length ? (
          <ul className="min-w-0 divide-y divide-border/60 rounded-2xl bg-surface-subtle px-4">
            {posts.items.map((post) => (
              <li key={post.id}>
                <EntertainmentLink post={post} />
              </li>
            ))}
          </ul>
        ) : (
          <BrowseEmpty title="当前分类暂无文章">
            {category !== "ALL" || page > 0 ? (
              <button
                type="button"
                className="min-h-11 text-sm text-primary"
                onClick={() => select("ALL")}
              >
                查看全部分类
              </button>
            ) : (
              <Link
                to="/discover"
                search={{ tab: "announcements" }}
                className="inline-flex min-h-11 items-center text-sm text-primary"
              >
                浏览公告
              </Link>
            )}
          </BrowseEmpty>
        )}
      </section>
      <Pagination
        page={page}
        size={size}
        total={posts?.totalElements ?? 0}
        onPage={(next) => void navigate({ search: (prev) => ({ ...prev, page: next }) })}
      />
    </div>
  );
}
