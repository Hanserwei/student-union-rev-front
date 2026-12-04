import type { components } from "@student-union/api-client";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { FavoriteButton, useFavoriteStatus } from "../../identity";
import { ListingCard } from "./listing-card";

export function ListingGrid({
  items,
}: {
  items: readonly components["schemas"]["ListingCardResponse"][];
}): ReactElement {
  const city = useCityCode();
  const status = useFavoriteStatus(
    city,
    items.map((item) => item.id),
  );
  return (
    <>
      {status.error && <QueryError error={status.error} retry={status.retry} />}
      <ul
        aria-label="档案列表"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
      >
        {items.map((item) => (
          <li className="min-w-0" key={item.id ?? item.displayCode}>
            <ListingCard
              listing={item}
              favoriteAction={
                item.id &&
                item.displayCode && (
                  <FavoriteButton
                    listingId={item.id}
                    displayCode={item.displayCode}
                    city={city}
                    owner={status.owner}
                    saved={status.saved.has(item.id)}
                    ready={status.ready}
                  />
                )
              }
            />
          </li>
        ))}
      </ul>
    </>
  );
}
