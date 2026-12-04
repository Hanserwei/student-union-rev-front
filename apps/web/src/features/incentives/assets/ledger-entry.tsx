import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import type { ReactElement } from "react";

export function LedgerEntry({
  entry,
}: {
  entry: components["schemas"]["PointsLedgerEntry"];
}): ReactElement {
  const { availableDelta, frozenDelta } = entry;
  return (
    <li className="grid gap-2 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 wrap-anywhere text-sm font-semibold">
          {entry.description || "积分变动"}
        </h2>
        <strong
          className={`break-all text-right text-base tabular-nums ${availableDelta > 0 ? "text-success" : availableDelta < 0 ? "text-destructive" : "text-muted-foreground"}`}
        >
          <span className="sr-only">可用变动 </span>
          {availableDelta > 0 ? `+${availableDelta}` : availableDelta}
        </strong>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
        {entry.occurredAt && (
          <time dateTime={entry.occurredAt}>{formatLocal(entry.occurredAt)}</time>
        )}
        {frozenDelta !== 0 && (
          <span
            className={`rounded-full px-2 py-1 font-medium ${frozenDelta > 0 ? "bg-warning/10 text-warning" : "bg-success/10 text-success"}`}
          >
            {frozenDelta > 0 ? `冻结 +${frozenDelta}` : `释放 ${frozenDelta}`}
          </span>
        )}
      </div>
      <p className="border-t border-border pt-2 text-xs text-muted-foreground tabular-nums">
        变动后余额 · 可用 {entry.availableBalanceAfter} / 冻结 {entry.frozenBalanceAfter}
      </p>
    </li>
  );
}
