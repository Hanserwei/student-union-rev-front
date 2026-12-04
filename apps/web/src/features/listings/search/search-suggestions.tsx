import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { type ReactElement, useEffect, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { suggestOptions } from "../api/browse-options";
import { keywordSchema } from "../schemas/browse";

export function SearchSuggestions({
  draft,
  submitted,
}: {
  draft: string;
  submitted: string;
}): ReactElement | null {
  const city = useCityCode();
  const keyword = keywordSchema.safeParse(draft).data ?? "";
  const [stable, setStable] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setStable(keyword), 250);
    return () => window.clearTimeout(timer);
  }, [keyword]);
  const ready = Boolean(keyword) && stable === keyword && keyword !== submitted;
  const query = useQuery({ ...suggestOptions(city, stable), enabled: ready });
  if (!ready) return null;
  if (query.isPending) return <Skeleton aria-label="正在查找候选档案" className="h-14" />;
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />;
  function exact(code: string | undefined): number {
    return Number(code?.toLowerCase() === stable.toLowerCase());
  }
  const matches = query.data
    .filter((item) => item.displayCode)
    .toSorted((a, b) => exact(b.displayCode) - exact(a.displayCode));
  return (
    <section aria-label="搜索建议" className="rounded-xl border border-border bg-card px-3">
      {matches.length ? (
        <ul className="divide-y divide-border">
          {matches.map(
            (item) =>
              item.displayCode && (
                <li key={item.displayCode}>
                  <Link
                    to="/listings/$displayCode"
                    params={{ displayCode: item.displayCode }}
                    className="flex min-h-11 items-center justify-between gap-3 py-2.5 active:bg-muted"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-xs tabular-nums text-primary">
                          {item.displayCode}
                        </span>
                        <span className="truncate text-sm font-medium">{item.stageName}</span>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {[item.districtName, item.landmark].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <ArrowUpRight
                      aria-hidden
                      size={16}
                      className="shrink-0 text-muted-foreground"
                    />
                  </Link>
                </li>
              ),
          )}
        </ul>
      ) : (
        <p className="py-3 text-sm text-muted-foreground">暂无候选档案，可提交搜索查看全部结果。</p>
      )}
    </section>
  );
}
