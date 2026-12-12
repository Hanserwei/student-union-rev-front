import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ListingGrid, ListingGridSkeleton } from "../../listings";
import { collectionListingsOptions, collectionOptions } from "../api/collections";
import { CollectionCover } from "./collection-cover";
import { detailCover } from "./collection-layout";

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
  if (detail.isPending)
    return (
      <div role="status" className="grid gap-5" aria-busy="true" aria-label="正在加载专区">
        <Skeleton className={`rounded-2xl ${detailCover}`} />
        <ListingGridSkeleton />
      </div>
    );
  if (detail.isError)
    return <QueryError error={detail.error} retry={() => void detail.refetch()} />;
  const card = detail.data.collection;
  const data = needListings ? listings.data : detail.data.listings;
  return (
    <section className="grid min-w-0 gap-5">
      <header className="grid min-w-0 gap-3 wrap-anywhere">
        <div
          className={`relative isolate flex flex-col items-start justify-end gap-6 overflow-hidden rounded-2xl bg-muted p-5 text-media-scrim-foreground sm:p-6 ${detailCover}`}
        >
          <CollectionCover collection={card} />
          <h1 className="line-clamp-2 text-base font-semibold leading-snug md:text-xl">
            {card?.title ?? slug}
          </h1>
        </div>
        {card?.description?.trim() && (
          <p className="px-1 text-[15px] leading-relaxed text-muted-foreground">
            {card.description}
          </p>
        )}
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
