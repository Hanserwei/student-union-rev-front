import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
import type { ReactElement } from "react";
import { availabilityLabels } from "../schemas/browse";

const variants = {
  OPEN: "success",
  RESTING: "warning",
  UNKNOWN: "secondary",
} as const;

export function AvailabilityBadge({
  status = "UNKNOWN",
}: {
  status: components["schemas"]["ListingCardResponse"]["availabilityStatus"];
}): ReactElement {
  return (
    <Badge variant={variants[status]} className="shrink-0 whitespace-nowrap">
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {availabilityLabels[status]}
    </Badge>
  );
}
