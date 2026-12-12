import { Input } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { faqOptions } from "../api/content";
import { CategoryChip } from "./category-chip";
import { FaqAccordion } from "./faq-accordion";

const route = getRouteApi("/discover");

function categoryLabel(value: string | undefined): string {
  return value?.trim() || "未分类";
}

export function Faqs(): ReactElement {
  const { q = "", faqCategory } = route.useSearch();
  const navigate = route.useNavigate();
  const result = useQuery(faqOptions(useCityCode(), q.trim()));
  const categories = new Set(result.data?.map((item) => categoryLabel(item.category)));
  if (faqCategory) categories.add(faqCategory);
  const rows = result.data?.filter(
    (item) => item.id && (!faqCategory || categoryLabel(item.category) === faqCategory),
  );
  const select = (next: string | undefined): void => {
    void navigate({ search: (prev) => ({ ...prev, faqCategory: next }), resetScroll: false });
  };
  return (
    <div className="grid min-w-0 gap-3">
      <div className="relative min-w-0">
        <Search
          size={17}
          aria-hidden
          className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="搜索常见问答"
          placeholder="搜索问题或关键词"
          value={q}
          className="min-h-12 rounded-full border-transparent bg-surface-subtle ps-11 text-base hover:border-input md:min-h-12 md:text-base"
          onChange={(event) => {
            const value = event.currentTarget.value;
            void navigate({
              search: (prev) => ({ ...prev, q: value || undefined }),
              replace: true,
              resetScroll: false,
            });
          }}
        />
      </div>
      {result.isPending ? (
        <ReaderSkeleton />
      ) : result.isError ? (
        <QueryError error={result.error} retry={() => void result.refetch()} />
      ) : (
        <>
          {categories.size > 0 && (
            <fieldset
              aria-label="问答分类"
              className="scrollbar-none flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain"
            >
              <CategoryChip
                selected={!faqCategory}
                label="全部"
                onSelect={() => select(undefined)}
              />
              {[...categories].map((category) => (
                <CategoryChip
                  key={category}
                  selected={category === faqCategory}
                  label={category}
                  onSelect={() => select(category)}
                />
              ))}
            </fieldset>
          )}
          {rows?.length ? (
            <FaqAccordion items={rows} />
          ) : (
            <BrowseEmpty title={q || faqCategory ? "没有找到匹配的问题" : "当前城市暂无问答"}>
              {q || faqCategory ? (
                <button
                  type="button"
                  className="min-h-11 text-sm text-primary"
                  onClick={() => void navigate({ search: { tab: "faqs" } })}
                >
                  清空筛选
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
        </>
      )}
    </div>
  );
}
