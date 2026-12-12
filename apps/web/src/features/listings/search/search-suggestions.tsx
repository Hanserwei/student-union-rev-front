import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactElement, useEffect, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { fadeUpVariants } from "../../../lib/motion";
import { QueryError } from "../../../lib/query-error";
import { suggestOptions } from "../api/browse-options";
import { keywordSchema } from "../schemas/browse";

export function SearchSuggestions({ draft }: { draft: string }): ReactElement | null {
  const city = useCityCode();
  const reducedMotion = useReducedMotion();
  const keyword = keywordSchema.safeParse(draft).data ?? "";
  const [stable, setStable] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setStable(keyword), 250);
    return () => window.clearTimeout(timer);
  }, [keyword]);
  const ready = Boolean(keyword) && stable === keyword;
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
    <motion.section
      aria-label="搜索建议"
      initial={reducedMotion ? false : "hidden"}
      animate="visible"
      variants={fadeUpVariants}
      className="min-w-0 rounded-2xl bg-surface-subtle px-4"
    >
      {matches.length ? (
        <ul className="divide-y divide-border/60">
          {matches.map(
            (item) =>
              item.displayCode && (
                <li key={item.displayCode}>
                  <Link
                    to="/listings/$displayCode"
                    params={{ displayCode: item.displayCode }}
                    className="-mx-4 flex min-h-14 items-center justify-between gap-3 rounded-2xl px-4 py-3 hover:bg-muted active:bg-accent motion-safe:transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`max-w-[55%] shrink-0 truncate rounded-full px-2 py-1 font-mono text-xs font-medium tabular-nums ${exact(item.displayCode) ? "bg-primary-soft text-primary-soft-foreground" : "bg-secondary text-secondary-foreground"}`}
                        >
                          {item.displayCode}
                        </span>
                        <span className="truncate text-sm font-medium">{item.stageName}</span>
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground empty:hidden">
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
    </motion.section>
  );
}
