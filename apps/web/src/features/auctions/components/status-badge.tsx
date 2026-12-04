import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
import type { ReactElement } from "react";

const states = {
  ACTIVE: ["进行中", "bg-success/10 text-success"],
  SETTLED: ["已结算", "bg-secondary text-secondary-foreground"],
  SCHEDULED: ["未开始", "bg-muted text-muted-foreground"],
  CANCELLED: ["已取消", "bg-destructive/10 text-destructive"],
} as const;
export function StatusBadge({
  status,
}: {
  status: components["schemas"]["AuctionCard"]["status"];
}): ReactElement | null {
  if (!status) return null;
  const [label, tone] = states[status];
  return <Badge className={tone}>{label}</Badge>;
}
