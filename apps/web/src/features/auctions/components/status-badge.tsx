import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
import type { ReactElement } from "react";

const states = {
  ACTIVE: ["进行中", "success"],
  SETTLED: ["已结算", "info"],
  SCHEDULED: ["未开始", "secondary"],
  CANCELLED: ["已取消", "destructive"],
  PENDING: ["待结算", "warning"],
} as const;
export function StatusBadge({
  status,
}: {
  status: components["schemas"]["AuctionCard"]["status"] | "PENDING";
}): ReactElement | null {
  if (!status) return null;
  const [label, variant] = states[status];
  return <Badge variant={variant}>{label}</Badge>;
}
