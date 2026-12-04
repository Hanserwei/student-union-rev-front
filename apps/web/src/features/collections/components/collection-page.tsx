import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { ListingGrid, ListingGridSkeleton } from "../../listings";
import { collectionListingsOptions, collectionOptions } from "../api/collections";

const route = getRouteApi("/collections/$slug");

export function CollectionPage(): ReactElement {
  const { slug } = route.useParams();
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const city = useCityCode();
  const detail = useQuery(collectionOptions(city, slug, size));
  // 详情已包含首页档案，翻页只请求档案切片，保留专区头部。
  const needListings = page !== 0 || (detail.isSuccess && !detail.data.listings);
  const listings = useQuery({
    ...collectionListingsOptions(city, slug, page, size),
    enabled: needListings && detail.isSuccess,
  });
  if (detail.isPending) return <ReaderSkeleton />;
  if (detail.isError)
    return <QueryError error={detail.error} retry={() => void detail.refetch()} />;
  const card = detail.data.collection;
  const data = needListings ? listings.data : detail.data.listings;
  return (
    <section className="grid gap-4">
      <header className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <CoverImage src={card?.coverUrl} className="size-16 rounded-lg" />
        <div className="min-w-0">
          <h1 className="break-words text-base font-semibold leading-snug">
            {card?.title ?? slug}
          </h1>
          {card?.description && (
            <p className="mt-1 wrap-anywhere text-[15px] leading-relaxed">{card.description}</p>
          )}
          {card && (
            <p className="mt-2 text-xs tabular-nums text-muted-foreground">
              {card.matchingCount} 份档案
            </p>
          )}
        </div>
      </header>
      {needListings && listings.isPending ? (
        <ListingGridSkeleton />
      ) : needListings && listings.isError ? (
        <QueryError error={listings.error} retry={() => void listings.refetch()} />
      ) : (
        <>
          {data?.items?.length ? (
            <ListingGrid items={data.items} />
          ) : (
            <BrowseEmpty title="本页暂无匹配档案">
              <Link
                to="/collections"
                className="inline-flex min-h-11 items-center text-sm text-primary"
              >
                查看全部专区
              </Link>
            </BrowseEmpty>
          )}
          <Pagination
            page={page}
            size={size}
            total={data?.totalElements ?? 0}
            onPage={(next) => void navigate({ search: { page: next, size } })}
          />
        </>
      )}
    </section>
  );
}
