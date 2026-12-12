import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { resultsOptions } from "../api/browse-options";
import { ListingGrid } from "../cards/listing-grid";
import { ListingGridSkeleton } from "../cards/listing-grid-skeleton";
import { readHistory, writeHistory } from "./history";
import { SearchHistory } from "./search-history";
import { SearchInput } from "./search-input";

const route = getRouteApi("/search");

export function SearchPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const [history, setHistory] = useState(readHistory);
  const city = useCityCode();
  const results = useQuery({ ...resultsOptions(city, search), enabled: Boolean(search.q) });
  const items = results.data?.results?.items ?? [];
  const total = results.data?.results?.totalElements ?? 0;
  function submit(keyword: string): void {
    setHistory(writeHistory([keyword, ...history]));
    void navigate({ search: { q: keyword, page: 0, size: search.size } });
  }
  return (
    <div className="space-y-5">
      <h1 className="sr-only">搜索档案</h1>
      <SearchInput
        key={search.q ?? ""}
        submitted={search.q ?? ""}
        onSearch={submit}
        history={
          <SearchHistory
            entries={history}
            onSelect={submit}
            onClear={() => setHistory(writeHistory([]))}
          />
        }
        onClear={() => void navigate({ search: {}, replace: true })}
      >
        {search.q &&
          (results.isPending ? (
            <ListingGridSkeleton />
          ) : results.isError ? (
            <QueryError error={results.error} retry={() => void results.refetch()} />
          ) : (
            <section aria-label="搜索结果" className="space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold" aria-live="polite">
                搜索结果{" "}
                <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium tabular-nums text-primary-soft-foreground">
                  共 {total} 条
                </span>
              </h2>
              {items.length ? (
                <ListingGrid items={items} />
              ) : (
                <BrowseEmpty title="没有找到匹配的档案">
                  <Button variant="outline" onClick={() => void navigate({ search: {} })}>
                    重新搜索
                  </Button>
                </BrowseEmpty>
              )}
              <Pagination
                total={total}
                size={search.size}
                page={search.page}
                onPage={(page) => void navigate({ search: { ...search, page } })}
              />
            </section>
          ))}
      </SearchInput>
    </div>
  );
}
