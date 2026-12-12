import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { type ReactElement, useRef } from "react";
import { useCityCode } from "../../../lib/city";
import { gallerySize, MediaGallery } from "../../../lib/media-gallery";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { ListingReports } from "../../reports";
import { contactOptions } from "./contact-options";
import { ListingActionBar } from "./listing-action-bar";
import { ListingContacts } from "./listing-contacts";
import { ListingFavorite } from "./listing-favorite";
import { ListingOffers } from "./listing-offers";
import { ListingProfile } from "./listing-profile";
import { MemberRealShots } from "./member-real-shots";

const route = getRouteApi("/listings/$displayCode");

const heroClass = "-mx-3.5 -mt-4 sm:mx-0 sm:mt-0 sm:rounded-3xl sm:shadow-card";

export function ListingDetailPage(): ReactElement {
  const { displayCode } = route.useParams();
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const city = useCityCode();
  const contactHeading = useRef<HTMLHeadingElement>(null);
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
      <div
        role="status"
        aria-label="正在加载档案"
        aria-busy="true"
        className="space-y-4 sm:space-y-5"
      >
        <div className={heroClass}>
          <Skeleton className={`${gallerySize} rounded-none sm:rounded-3xl`} />
        </div>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-20 rounded-2xl" />
      </div>
    );
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />;
  const listing = query.data;
  const contacts = contactOptions(listing.contacts ?? []);
  const canContact = contacts.some((contact) => !contact.disabled);
  return (
    // 壳层已为二级页预留 2rem 和手势区。这里补足操作栏高度及桌面悬浮间距。
    <article className="mx-auto w-full max-w-2xl space-y-4 pb-16 wrap-anywhere sm:space-y-5 md:pb-20">
      <MediaGallery
        key={listing.id ?? displayCode}
        className={heroClass}
        title={listing.stageName?.trim() || displayCode}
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
      <ListingContacts ref={contactHeading} contacts={contacts} />
      {listing.realShotCount > 0 && (
        <MemberRealShots displayCode={displayCode} count={listing.realShotCount} city={city} />
      )}
      <ListingReports
        displayCode={displayCode}
        showWriteLink={canContact}
        page={page}
        size={size}
        onPage={(next) => void navigate({ search: { page: next, size } })}
      />
      <ListingActionBar
        displayCode={displayCode}
        listing={listing}
        contactHeading={canContact ? contactHeading : null}
      />
    </article>
  );
}
