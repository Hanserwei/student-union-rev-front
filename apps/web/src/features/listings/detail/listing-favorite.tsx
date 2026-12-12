import type { ReactElement } from "react";
import { QueryError } from "../../../lib/query-error";
import { FavoriteButton, useFavoriteStatus } from "../../identity";
import { FavoriteFeedback } from "../cards/favorite-feedback";

interface ListingFavoriteProps {
  listingId: string;
  displayCode: string;
  city: string | undefined;
}

export function ListingFavorite({
  listingId,
  displayCode,
  city,
}: ListingFavoriteProps): ReactElement {
  const status = useFavoriteStatus(city, [listingId]);
  if (status.error) return <QueryError error={status.error} retry={status.retry} />;
  return (
    <FavoriteFeedback>
      <FavoriteButton
        listingId={listingId}
        displayCode={displayCode}
        city={city}
        owner={status.owner}
        saved={status.saved.has(listingId)}
        ready={status.ready}
      />
    </FavoriteFeedback>
  );
}
