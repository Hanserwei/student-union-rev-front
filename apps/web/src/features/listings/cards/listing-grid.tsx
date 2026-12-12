import type { components } from "@student-union/api-client";
import { motion, useReducedMotion } from "motion/react";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { fadeUpVariants } from "../../../lib/motion";
import { QueryError } from "../../../lib/query-error";
import { FavoriteButton, useFavoriteStatus } from "../../identity";
import { ListingCard } from "./listing-card";
import { listingGridClass } from "./listing-layout";

export function ListingGrid({
  items,
}: {
  items: readonly components["schemas"]["ListingCardResponse"][];
}): ReactElement {
  const city = useCityCode();
  const reducedMotion = useReducedMotion();
  const status = useFavoriteStatus(
    city,
    items.map((item) => item.id),
  );
  return (
    <>
      {status.error && <QueryError error={status.error} retry={status.retry} />}
      <motion.ul
        initial={reducedMotion ? false : "hidden"}
        animate="visible"
        variants={fadeUpVariants}
        aria-label="档案列表"
        className={listingGridClass}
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
      </motion.ul>
    </>
  );
}
