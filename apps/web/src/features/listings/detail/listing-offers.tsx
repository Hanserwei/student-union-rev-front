import type { components } from "@student-union/api-client";
import { Card } from "@student-union/ui";
import type { ReactElement } from "react";

type Offer = components["schemas"]["OfferResponse"];

export function ListingOffers({ offers }: { offers: readonly Offer[] }): ReactElement | null {
  if (!offers.length) return null;
  return (
    <Card className="rounded-xl p-4">
      <h2 className="font-semibold">价格档位</h2>
      <ul className="mt-1 divide-y divide-border">
        {offers
          .toSorted((a, b) => a.sortOrder - b.sortOrder)
          .map((offer) => (
            <li
              key={`${offer.sortOrder}-${offer.label}-${offer.priceAmount}`}
              className="flex flex-wrap items-baseline justify-between gap-2 py-3 last:pb-0"
            >
              <div>
                {offer.label?.trim() && <p className="text-sm font-medium">{offer.label}</p>}
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {offer.serviceCount} 次
                  {offer.durationMinutes != null && ` · ${offer.durationMinutes} 分钟`}
                </p>
              </div>
              <strong className="text-base tabular-nums">
                {offer.currency === "CNY" ? "¥" : offer.currency && `${offer.currency} `}
                {offer.priceAmount.toLocaleString("zh-CN")}
              </strong>
            </li>
          ))}
      </ul>
    </Card>
  );
}
