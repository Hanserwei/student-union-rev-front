import type { components } from "@student-union/api-client";
import type { ReactElement } from "react";
import { availabilityLabels } from "../schemas/browse";

const dotColors = {
  OPEN: "bg-success",
  RESTING: "bg-warning",
  UNKNOWN: "bg-muted-foreground",
} as const;

export function AvailabilityBadge({
  status = "UNKNOWN",
}: {
  status: components["schemas"]["ListingCardResponse"]["availabilityStatus"];
}): ReactElement {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card/95 px-2 py-1 text-[11px] leading-none text-card-foreground">
      <span className={`size-1.5 rounded-full ${dotColors[status]}`} />
      {availabilityLabels[status]}
    </span>
  );
}
