import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { QueryError } from "../../../lib/query-error";
import { collectionsOptions } from "../api/collections";

const albumClass =
  "h-24 w-44 shrink-0 snap-start rounded-2xl min-[24rem]:h-28 min-[24rem]:w-48 sm:h-32 sm:w-56";
const arrowClass =
  "hidden size-11 place-items-center rounded-full hover:bg-muted active:bg-accent disabled:pointer-events-none disabled:text-muted-foreground disabled:opacity-50 md:grid";
const backdrops = ["rose", "jade", "amber", "neutral"] as const;

export function CollectionStrip(): ReactElement | null {
  const result = useQuery(collectionsOptions(useCityCode()));
  const strip = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  useEffect(() => {
    const row = strip.current;
    if (!row || !result.data || typeof ResizeObserver === "undefined") return;
    const updateEdges = (): void => {
      setAtStart(row.scrollLeft <= 1);
      setAtEnd(row.scrollWidth - row.clientWidth - row.scrollLeft <= 1);
    };
    const observer = new ResizeObserver(updateEdges);
    observer.observe(row);
    row.addEventListener("scroll", updateEdges);
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", updateEdges);
    };
  }, [result.data]);

  function slide(direction: -1 | 1): void {
    const row = strip.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.75 });
  }

  if (result.isPending)
    return (
      <div role="status" aria-label="正在加载专区" className="overflow-hidden max-sm:-mt-1">
        <div className="flex h-11 items-center">
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="flex gap-3">
          {backdrops.map((key) => (
            <Skeleton key={key} className={albumClass} />
          ))}
        </div>
      </div>
    );
  if (result.isError)
    return <QueryError error={result.error} retry={() => void result.refetch()} />;
  const visible = result.data.filter((item) => item.slug && item.title);
  if (visible.length === 0) return null;
  return (
    <section aria-label="当前城市专区" className="min-w-0 max-sm:-mt-1">
      <div className="flex items-center gap-2">
        <h2 className="mr-auto text-base font-semibold">精选专区</h2>
        {(!atStart || !atEnd) && (
          <>
            <button
              type="button"
              aria-label="向前浏览专区"
              disabled={atStart}
              onClick={() => slide(-1)}
              className={arrowClass}
            >
              <ChevronLeft size={17} aria-hidden />
            </button>
            <button
              type="button"
              aria-label="向后浏览专区"
              disabled={atEnd}
              onClick={() => slide(1)}
              className={arrowClass}
            >
              <ChevronRight size={17} aria-hidden />
            </button>
          </>
        )}
        <Link
          to="/collections"
          className="inline-flex min-h-11 items-center gap-0.5 text-xs text-muted-foreground hover:text-primary"
        >
          全部专区
          <ChevronRight aria-hidden size={14} />
        </Link>
      </div>
      <div
        ref={strip}
        className="scrollbar-none -mx-3.5 flex snap-x snap-mandatory scroll-px-3.5 gap-3 overflow-x-auto overscroll-x-contain px-3.5 motion-safe:scroll-smooth sm:mx-0 sm:scroll-px-0 sm:px-0"
      >
        {visible.map(
          (item, index) =>
            item.slug && (
              <Link
                key={item.slug}
                to="/collections/$slug"
                params={{ slug: item.slug }}
                className={`group relative isolate flex flex-col items-start justify-end overflow-hidden bg-muted p-3 text-media-scrim-foreground focus-visible:-outline-offset-2 motion-safe:transition-transform motion-safe:active:scale-[0.98] sm:p-3.5 ${albumClass}`}
              >
                <div className="absolute inset-0 -z-10">
                  <CoverImage
                    src={item.coverUrl}
                    backdrop={backdrops[index % backdrops.length] ?? "neutral"}
                    className="size-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-media-scrim/90 via-media-scrim/65 via-50% to-transparent" />
                </div>
                <span className="mb-auto rounded-full bg-media-scrim/65 px-2 py-1 text-[11px] leading-none tabular-nums backdrop-blur-md">
                  {item.matchingCount} 份档案
                </span>
                <h3 className="w-full truncate text-base font-semibold">{item.title}</h3>
                {item.description?.trim() && (
                  <p className="mt-0.5 w-full truncate text-xs">{item.description}</p>
                )}
              </Link>
            ),
        )}
      </div>
    </section>
  );
}
