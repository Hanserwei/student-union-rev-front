import type { components } from "@student-union/api-client";
import { Coins, Wallet } from "lucide-react";
import type { ReactElement } from "react";

export function PointsBalance({
  summary,
}: {
  summary: components["schemas"]["IncentiveSummary"];
}): ReactElement {
  return (
    <dl
      aria-label="当前余额"
      className="relative isolate grid grid-cols-2 gap-5 overflow-hidden rounded-2xl bg-linear-to-br from-primary-soft via-surface-subtle to-warning-soft/75 p-5 text-xs tabular-nums"
    >
      <div className="col-span-full">
        <dt className="flex items-center gap-1.5 text-sm font-medium text-primary-soft-foreground">
          <Wallet size={16} aria-hidden />
          可用积分
        </dt>
        <dd className="mt-1 text-4xl font-semibold tracking-tight wrap-anywhere">
          {summary.availablePoints}
        </dd>
        <Coins
          aria-hidden
          className="absolute -right-3 -top-5 -z-10 size-36 -rotate-12 text-warning/10"
          strokeWidth={1}
        />
      </div>
      <div>
        <dt className="text-muted-foreground">冻结积分</dt>
        <dd className="mt-1 text-lg font-semibold wrap-anywhere">{summary.frozenPoints}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">总积分</dt>
        <dd className="mt-1 text-lg font-semibold wrap-anywhere">{summary.totalPoints}</dd>
      </div>
    </dl>
  );
}
