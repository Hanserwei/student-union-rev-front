import { Badge, type BadgeProps } from "@student-union/ui";
import type { ReactElement } from "react";

const tones: Readonly<Record<string, BadgeProps["variant"]>> = {
  ACTIVE: "success",
  APPROVED: "success",
  OPEN: "success",
  PUBLISHED: "success",
  SETTLED: "success",
  VERIFIED: "success",
  PENDING: "warning",
  PENDING_REVIEW: "warning",
  SCHEDULED: "info",
  REJECTED: "destructive",
  REVOKED: "destructive",
  CANCELLED: "secondary",
  RESTING: "warning",
};

export function StatusBadge({
  value,
  labels,
}: {
  value: string | undefined;
  labels: Readonly<Record<string, string>>;
}): ReactElement {
  return value ? (
    <Badge variant={tones[value] ?? "secondary"}>{labels[value] ?? value}</Badge>
  ) : (
    <span className="text-muted-foreground">—</span>
  );
}
