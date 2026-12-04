import type { components } from "@student-union/api-client";
import { Badge, Card } from "@student-union/ui";
import { BadgeCheck, MapPin } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { AvailabilityBadge } from "../cards/availability-badge";

type Profile = components["schemas"]["ListingDetailResponse"];

export function ListingProfile({
  listing,
  displayCode,
  favoriteAction,
}: {
  listing: Profile;
  displayCode: string;
  favoriteAction?: ReactNode;
}): ReactElement {
  const location = [listing.district?.name, listing.landmark]
    .filter((value) => value?.trim())
    .join(" · ");
  const fields = [
    ["年龄", `${listing.age} 岁`],
    ["身高", listing.heightCm == null ? null : `${listing.heightCm} cm`],
    ["体重", listing.weightDescription],
    ["罩杯", listing.cupDescription],
  ];
  return (
    <Card className="space-y-4 rounded-xl p-4">
      <header className="relative">
        {favoriteAction && <div className="float-right ml-2">{favoriteAction}</div>}
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {listing.displayCode ?? displayCode}
          </span>
          {listing.verifiedBadge && (
            <Badge variant="secondary" className="bg-success/10 text-success">
              <BadgeCheck className="size-3.5" />
              已认证
            </Badge>
          )}
          {listing.availabilityStatus && <AvailabilityBadge status={listing.availabilityStatus} />}
        </div>
        <h1 className="wrap-anywhere text-base font-semibold leading-snug">
          {listing.stageName?.trim() || displayCode}
        </h1>
        {location && (
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
            {location}
          </p>
        )}
        {listing.publicVerifiedOn && (
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            公开认证日期 <time dateTime={listing.publicVerifiedOn}>{listing.publicVerifiedOn}</time>
          </p>
        )}
      </header>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3 sm:grid-cols-4">
        {fields.map(
          ([label, value]) =>
            value?.trim() && (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-sm font-medium tabular-nums">{value}</dd>
              </div>
            ),
        )}
      </dl>
      {listing.profileSummary?.trim() && (
        <div>
          <h2 className="text-sm font-semibold">简介</h2>
          <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed">
            {listing.profileSummary}
          </p>
        </div>
      )}
      {listing.serviceDescription?.trim() && (
        <div>
          <h2 className="text-sm font-semibold">服务说明</h2>
          <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed">
            {listing.serviceDescription}
          </p>
        </div>
      )}
      {!!listing.tags?.some((tag) => tag.name?.trim()) && (
        <div className="flex flex-wrap gap-1.5">
          {listing.tags.map(
            (tag) =>
              tag.name?.trim() && (
                <Badge
                  variant="secondary"
                  className="max-w-full"
                  key={tag.id ?? tag.code ?? tag.name}
                >
                  {tag.name}
                </Badge>
              ),
          )}
        </div>
      )}
    </Card>
  );
}
