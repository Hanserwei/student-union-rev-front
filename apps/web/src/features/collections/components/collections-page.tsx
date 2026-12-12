import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { collectionsOptions } from "../api/collections";
import { albumCard, albumGrid } from "./collection-layout";
import { CollectionLink } from "./collection-link";

export function CollectionsPage(): ReactElement {
  const result = useQuery(collectionsOptions(useCityCode()));
  const visible = result.data?.filter((item) => item.slug && item.title);
  return (
    <section className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight md:text-2xl">专区</h1>
      {result.isPending ? (
        <div role="status" aria-label="正在加载专区" className={albumGrid}>
          {["a", "b", "c", "d", "e", "f"].map((key) => (
            <Skeleton key={key} className={`rounded-2xl ${albumCard}`} />
          ))}
        </div>
      ) : result.isError ? (
        <QueryError error={result.error} retry={() => void result.refetch()} />
      ) : visible?.length ? (
        <div className={albumGrid}>
          {visible.map((item) => (
            <CollectionLink key={item.slug} collection={item} />
          ))}
        </div>
      ) : (
        <BrowseEmpty title="当前城市暂无专区">
          <Link to="/" className="inline-flex min-h-11 items-center text-sm text-primary">
            浏览车库
          </Link>
        </BrowseEmpty>
      )}
    </section>
  );
}
