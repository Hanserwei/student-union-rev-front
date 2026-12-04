import type { components } from "@student-union/api-client";
import type { ReactElement } from "react";
import { ListingCard } from "./listing-card";

export function ListingGrid({
  items,
}: {
  items: readonly components["schemas"]["ListingCardResponse"][];
}): ReactElement {
  return (
    <ul
      aria-label="档案列表"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
    >
      {items.map((item) => (
        <li className="min-w-0" key={item.id ?? item.displayCode}>
          <ListingCard listing={item} />
        </li>
      ))}
    </ul>
  );
}
