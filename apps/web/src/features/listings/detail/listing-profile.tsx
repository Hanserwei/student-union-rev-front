import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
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
  const location = [listing.district?.name?.trim(), listing.landmark?.trim()]
    .filter(Boolean)
    .join(" · ");
  const fields = [
    { label: "年龄", value: listing.age == null ? null : `${listing.age} 岁` },
    { label: "身高", value: listing.heightCm == null ? null : `${listing.heightCm} cm` },
    { label: "体重", value: listing.weightDescription?.trim() },
    { label: "罩杯", value: listing.cupDescription?.trim() },
  ].filter(({ value }) => value);
  const tags = listing.tags?.filter((tag) => tag.name?.trim());
  const verifiedOn = listing.publicVerifiedOn?.trim();
  const descriptions = [
    { title: "简介", text: listing.profileSummary?.trim() },
    { title: "服务说明", text: listing.serviceDescription?.trim() },
  ].filter(({ text }) => text);

  return (
    <div className="space-y-4">
      <header className="space-y-1.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold leading-snug">
                {listing.stageName?.trim() || displayCode}
              </h1>
              {listing.verifiedBadge && (
                <Badge variant="success" className="h-6">
                  <BadgeCheck aria-hidden className="size-3.5" />
                  已认证
                </Badge>
              )}
              {listing.availabilityStatus && (
                <AvailabilityBadge status={listing.availabilityStatus} />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
              <span className="font-mono tabular-nums">{listing.displayCode || displayCode}</span>
              {location && (
                <span className="flex items-center gap-1">
                  <MapPin aria-hidden className="size-3.5 shrink-0" />
                  {location}
                </span>
              )}
            </div>
          </div>
          {favoriteAction}
        </div>
        {verifiedOn && (
          <p className="text-xs text-muted-foreground tabular-nums">
            公开认证日期 <time dateTime={verifiedOn}>{verifiedOn}</time>
          </p>
        )}
      </header>
      {fields.length > 0 && (
        <dl className="grid auto-cols-fr grid-flow-col divide-x divide-border/60 rounded-2xl bg-surface-subtle py-3 text-center">
          {fields.map(({ label, value }) => (
            <div
              key={label}
              className="space-y-1 px-2 only:flex only:items-center only:justify-between only:space-y-0 only:px-4"
            >
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-sm font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {tags && tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <Badge
              variant="secondary"
              className="max-w-full px-2.5"
              key={tag.id ?? tag.code ?? tag.name}
            >
              {tag.name}
            </Badge>
          ))}
        </div>
      )}
      {descriptions.length > 0 && (
        <div className="space-y-4 pt-2">
          {descriptions.map(({ title, text }) => (
            <section key={title} className="space-y-1.5">
              <h2 className="text-sm font-semibold">{title}</h2>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-secondary-foreground">
                {text}
              </p>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
