import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { History, Trash2 } from "lucide-react";
import { type ReactElement, useState } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { resultsOptions } from "../api/browse-options";
import { ListingGrid } from "../cards/listing-grid";
import { ListingGridSkeleton } from "../cards/listing-grid-skeleton";
import { readHistory, writeHistory } from "./history";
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
      <SearchInput key={search.q ?? ""} submitted={search.q ?? ""} onSearch={submit} />
      {history.length > 0 && (
        <section aria-label="搜索历史" className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <History aria-hidden size={16} />
              搜索历史
            </h2>
            <Button
              variant="ghost"
              className="min-h-11 text-xs text-muted-foreground"
              onClick={() => setHistory(writeHistory([]))}
            >
              <Trash2 aria-hidden size={14} />
              清空历史
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {history.map((keyword) => (
              <Button
                key={keyword}
                variant="outline"
                className="min-h-11 max-w-full rounded-full"
                onClick={() => submit(keyword)}
              >
                <span className="truncate">{keyword}</span>
              </Button>
            ))}
          </div>
        </section>
      )}
      {search.q &&
        (results.isPending ? (
          <ListingGridSkeleton />
        ) : results.isError ? (
          <QueryError error={results.error} retry={() => void results.refetch()} />
        ) : (
          <section aria-label="搜索结果" className="space-y-3">
            <h2 className="text-lg font-semibold">
              搜索结果{" "}
              <span className="text-sm font-normal tabular-nums text-muted-foreground">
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
    </div>
  );
}
