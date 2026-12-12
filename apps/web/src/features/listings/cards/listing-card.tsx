import type { components } from "@student-union/api-client";
import { createLink } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactElement, ReactNode } from "react";
import { setCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { gentleSpring, snappySpring } from "../../../lib/motion";
import { AvailabilityBadge } from "./availability-badge";
import { FavoriteFeedback } from "./favorite-feedback";
import { captionClass, coverClass } from "./listing-layout";
import { startingPrice } from "./starting-price";

const CardLink = createLink(motion.a);

interface ListingCardProps {
  listing:
    | components["schemas"]["ListingCardResponse"]
    | components["schemas"]["PublishedListingCardSummary"];
  city?: string | undefined;
  favoriteAction?: ReactNode;
}

export function ListingCard({ listing, city, favoriteAction }: ListingCardProps): ReactElement {
  const reducedMotion = useReducedMotion();
  const { displayCode, districtName, landmark, stageName, verifiedBadge } = listing;
  const tags = (listing.tags ?? []).filter((tag) => tag.name?.trim());
  const place = [districtName?.trim(), landmark?.trim()].filter(Boolean).join(" · ");
  const content = (
    <>
      <div className={`${coverClass} shadow-card`}>
        <motion.div
          className="size-full"
          variants={{ hover: { scale: 1.035 } }}
          transition={gentleSpring}
        >
          <CoverImage backdrop="neutral" src={listing.coverThumbnailUrl} className="size-full" />
        </motion.div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-linear-to-b from-media-scrim/20 via-transparent via-30% to-media-scrim/10"
        />
        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-1">
          {(displayCode || verifiedBadge) && (
            <span className="flex h-6 min-w-0 items-center gap-1 rounded-full bg-media-scrim/65 px-2 font-mono text-[11px] tabular-nums leading-none text-media-scrim-foreground backdrop-blur-md">
              {displayCode && <span className="truncate">{displayCode}</span>}
              {verifiedBadge && <BadgeCheck className="shrink-0" size={13} aria-label="已认证" />}
            </span>
          )}
          <AvailabilityBadge surface="cover" status={listing.availabilityStatus} />
        </div>
      </div>
      <div className={captionClass}>
        <div className="flex min-w-0 items-baseline justify-between gap-1.5">
          <span className="truncate text-base font-semibold leading-snug">
            {stageName?.trim() || displayCode}
          </span>
          <span className="shrink-0 text-[13px] font-semibold tabular-nums text-primary">
            {startingPrice(listing.minPriceAmount)}
          </span>
        </div>
        {place && <p className="row-start-2 truncate text-xs text-muted-foreground">{place}</p>}
        {tags.length > 0 && (
          <div className="row-start-3 flex min-w-0 items-center gap-1">
            {tags.slice(0, 2).map((tag) => (
              <span
                key={tag.id ?? tag.code ?? tag.name}
                className="truncate rounded-full bg-surface-subtle px-2 py-1 text-[11px] leading-none tabular-nums text-secondary-foreground"
              >
                {tag.name}
              </span>
            ))}
            {tags.length > 2 && (
              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                +{tags.length - 2}
              </span>
            )}
          </div>
        )}
      </div>
    </>
  );
  if (!displayCode) return <article>{content}</article>;
  return (
    <article className="relative">
      <CardLink
        to="/listings/$displayCode"
        params={{ displayCode }}
        className="block rounded-2xl focus-visible:outline-offset-4"
        {...(!reducedMotion && { whileHover: "hover", whileTap: { scale: 0.98 } })}
        transition={snappySpring}
        onClick={() => {
          if (city) setCityCode(city);
        }}
      >
        {content}
      </CardLink>
      {favoriteAction && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[3/4] items-end justify-end p-2.5">
          <FavoriteFeedback>{favoriteAction}</FavoriteFeedback>
        </div>
      )}
    </article>
  );
}
