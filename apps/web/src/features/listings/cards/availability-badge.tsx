import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
import type { ReactElement } from "react";
import { availabilityLabels } from "../schemas/browse";

const variants = {
  OPEN: "success",
  RESTING: "warning",
  UNKNOWN: "secondary",
} as const;

const dots = {
  OPEN: "bg-success",
  RESTING: "bg-warning",
  UNKNOWN: "bg-muted-foreground",
} as const;

const surfaces = {
  cover: "h-6 bg-background/90 text-foreground backdrop-blur-md",
  profile: "h-6",
  summary: "bg-transparent p-0 text-muted-foreground",
} as const;

export function AvailabilityBadge({
  status = "UNKNOWN",
  surface = "profile",
}: {
  status: components["schemas"]["ListingCardResponse"]["availabilityStatus"];
  surface?: keyof typeof surfaces;
}): ReactElement {
  return (
    <Badge
      variant={variants[status]}
      className={`shrink-0 gap-1.5 whitespace-nowrap ${surfaces[surface]}`}
    >
      <span aria-hidden className={`size-1.5 rounded-full ${dots[status]}`} />
      {availabilityLabels[status]}
    </Badge>
  );
}
