import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { MediaGallery } from "../../../lib/media-gallery";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { ListingReports } from "../../reports";
import { ListingContacts } from "./listing-contacts";
import { ListingFavorite } from "./listing-favorite";
import { ListingOffers } from "./listing-offers";
import { ListingProfile } from "./listing-profile";
import { MemberRealShots } from "./member-real-shots";

const route = getRouteApi("/listings/$displayCode");

export function ListingDetailPage(): ReactElement {
  const { displayCode } = route.useParams();
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const city = useCityCode();
  const query = useQuery(
    publicQuery(city, ["listing", displayCode], (client, signal) =>
      client.GET("/api/v1/public/listings/{displayCode}", {
        params: { path: { displayCode } },
        signal,
      }),
    ),
  );
  if (query.isPending)
    return (
      <div role="status" aria-label="正在加载档案" aria-busy="true" className="space-y-3">
        <Skeleton className="aspect-[4/5] md:max-h-[68dvh] w-full rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />;
  const listing = query.data;
  return (
    <article className="mx-auto w-full max-w-2xl space-y-3 wrap-anywhere">
      <MediaGallery
        key={listing.id ?? displayCode}
        className="-mx-3.5 -mt-4 sm:mx-0 sm:mt-0 sm:rounded-xl"
        title={listing.stageName ?? displayCode}
        media={(listing.media ?? []).toSorted((a, b) => a.sortOrder - b.sortOrder)}
      />
      <ListingProfile
        listing={listing}
        displayCode={displayCode}
        favoriteAction={
          listing.id && (
            <ListingFavorite listingId={listing.id} displayCode={displayCode} city={city} />
          )
        }
      />
      <ListingOffers offers={listing.offers ?? []} />
      <ListingContacts contacts={listing.contacts ?? []} />
      {listing.realShotCount > 0 && (
        <MemberRealShots displayCode={displayCode} count={listing.realShotCount} city={city} />
      )}
      <ListingReports
        displayCode={displayCode}
        page={page}
        size={size}
        onPage={(next) => void navigate({ search: { page: next, size } })}
      />
    </article>
  );
}
