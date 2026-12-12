import type { components } from "@student-union/api-client";
import type { ReactElement } from "react";

type Offer = components["schemas"]["OfferResponse"];

export function ListingOffers({ offers }: { offers: readonly Offer[] }): ReactElement | null {
  if (!offers.length) return null;
  return (
    <section className="space-y-3 border-t border-border/60 pt-5">
      <h2 className="text-base font-semibold">价格档位</h2>
      <ul className="divide-y divide-border/60 rounded-2xl bg-surface-subtle px-4">
        {offers
          .toSorted((a, b) => a.sortOrder - b.sortOrder)
          .map((offer) => (
            <li
              key={`${offer.sortOrder}-${offer.label}-${offer.priceAmount}`}
              className="flex min-h-14 items-center justify-between gap-3 py-3.5"
            >
              <div className="min-w-0 space-y-1">
                {offer.label?.trim() && <p className="text-sm font-medium">{offer.label}</p>}
                <p className="text-xs text-muted-foreground tabular-nums">
                  {offer.serviceCount} 次
                  {offer.durationMinutes != null && ` · ${offer.durationMinutes} 分钟`}
                </p>
              </div>
              <strong className="max-w-1/2 text-right text-base font-semibold tabular-nums">
                {offer.currency === "CNY" ? "¥" : offer.currency && `${offer.currency} `}
                {offer.priceAmount.toLocaleString("zh-CN")}
              </strong>
            </li>
          ))}
      </ul>
    </section>
  );
}
