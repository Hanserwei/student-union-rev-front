import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { collectionsOptions } from "../api/collections";
import { CollectionLink } from "./collection-link";

export function CollectionStrip(): ReactElement | null {
  const result = useQuery(collectionsOptions(useCityCode()));
  if (result.isPending) return <Skeleton className="h-20 w-full rounded-xl" />;
  if (result.isError)
    return <QueryError error={result.error} retry={() => void result.refetch()} />;
  const visible = result.data.filter((item) => item.slug && item.title);
  if (visible.length === 0) return null;
  return (
    <section aria-label="当前城市专区" className="min-w-0">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">精选专区</h2>
        <Link
          to="/collections"
          className="inline-flex min-h-11 items-center gap-1 text-xs text-primary"
        >
          全部专区
          <ChevronRight aria-hidden size={14} />
        </Link>
      </div>
      <div className="scrollbar-none flex snap-x gap-2 overflow-x-auto">
        {visible.map((item) => (
          <CollectionLink key={item.slug} collection={item} compact />
        ))}
      </div>
    </section>
  );
}
