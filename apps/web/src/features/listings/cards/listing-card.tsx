import type { components } from "@student-union/api-client";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { setCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { AvailabilityBadge } from "./availability-badge";

export function ListingCard({
  listing,
  city,
  favoriteAction,
}: {
  listing:
    | components["schemas"]["ListingCardResponse"]
    | components["schemas"]["PublishedListingCardSummary"];
  city?: string | undefined;
  favoriteAction?: ReactNode;
}): ReactElement {
  const {
    availabilityStatus = "UNKNOWN",
    displayCode,
    districtName,
    landmark,
    stageName,
    minPriceAmount,
    verifiedBadge,
  } = listing;
  const tags = (listing.tags ?? []).filter((tag) => tag.name);
  const place = [districtName, landmark].filter(Boolean).join(" · ");
  const content = (
    <>
      <div className="relative aspect-[3/4] overflow-hidden rounded-t-xl bg-muted">
        <CoverImage src={listing.coverThumbnailUrl} className="size-full" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-media-scrim/45 to-transparent"
        />
        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-1">
          <span className="flex min-w-0 items-center gap-1 rounded-full bg-media-scrim/85 px-2 py-1 font-mono text-[11px] tabular-nums leading-none text-media-scrim-foreground">
            <span className="truncate">{displayCode}</span>
            {verifiedBadge && <BadgeCheck className="shrink-0" size={13} aria-label="已认证" />}
          </span>
          <AvailabilityBadge status={availabilityStatus} />
        </div>
      </div>
      <div className="grid min-w-0 gap-2 p-3">
        <div className="flex min-w-0 items-baseline justify-between gap-1.5">
          <span className="truncate text-base font-semibold leading-snug">
            {stageName || displayCode}
          </span>
          <span className="shrink-0 text-xs font-semibold tabular-nums text-primary">
            {minPriceAmount == null ? "面议" : `¥${minPriceAmount} 起`}
          </span>
        </div>
        {place && (
          <p className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
            <MapPin aria-hidden size={12} className="shrink-0" />
            <span className="truncate">{place}</span>
          </p>
        )}
        {tags.length > 0 && (
          <div className="mt-0.5 flex min-w-0 items-center gap-1">
            {tags.slice(0, 2).map((tag) => (
              <span
                key={tag.id ?? tag.code ?? tag.name}
                className="truncate rounded-md bg-surface-subtle px-1.5 py-1 text-[11px] leading-none text-secondary-foreground"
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
  const cardClass =
    "block h-full min-w-0 overflow-hidden rounded-xl border border-border/80 bg-card text-card-foreground shadow-xs transition-[border-color,background-color,transform] hover:border-primary/45 hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.985] motion-reduce:transition-none";
  return displayCode ? (
    <article className="relative h-full">
      <Link
        to="/listings/$displayCode"
        params={{ displayCode }}
        className={cardClass}
        onClick={() => {
          if (city) setCityCode(city);
        }}
      >
        {content}
      </Link>
      {favoriteAction && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[3/4] items-end justify-end p-2">
          <div className="pointer-events-auto">{favoriteAction}</div>
        </div>
      )}
    </article>
  ) : (
    <article className={cardClass}>{content}</article>
  );
}
