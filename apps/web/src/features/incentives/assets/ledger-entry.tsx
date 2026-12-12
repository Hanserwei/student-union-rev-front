import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Badge } from "@student-union/ui";
import { ArrowDownLeft, ArrowUpRight, LockKeyhole, LockKeyholeOpen, Minus } from "lucide-react";
import type { ReactElement } from "react";

const directions = {
  gain: {
    icon: ArrowDownLeft,
    circle: "bg-success-soft text-success-soft-foreground",
    amount: "text-success",
  },
  cost: {
    icon: ArrowUpRight,
    circle: "bg-destructive-soft text-destructive-soft-foreground",
    amount: "text-destructive",
  },
  flat: { icon: Minus, circle: "bg-muted text-muted-foreground", amount: "text-muted-foreground" },
};

export function LedgerEntry({
  entry,
}: {
  entry: components["schemas"]["PointsLedgerEntry"];
}): ReactElement {
  const { availableDelta, frozenDelta } = entry;
  const direction =
    availableDelta > 0 ? directions.gain : availableDelta < 0 ? directions.cost : directions.flat;
  const Icon = frozenDelta > 0 ? LockKeyhole : frozenDelta < 0 ? LockKeyholeOpen : direction.icon;
  return (
    <li className="group flex items-start gap-3 px-4 tabular-nums">
      <span
        className={`mt-4 grid size-8 shrink-0 place-items-center rounded-full ${direction.circle}`}
      >
        <Icon aria-hidden size={16} />
      </span>
      <div className="grid min-w-0 flex-1 gap-1.5 py-3.5 text-xs text-muted-foreground border-b border-border/75 group-last:border-0">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="min-w-0 text-[15px] font-semibold text-foreground wrap-anywhere">
            {entry.description || "积分变动"}
          </h3>
          <strong
            className={`max-w-1/2 text-right text-lg leading-tight font-semibold wrap-anywhere ${direction.amount}`}
          >
            <span className="sr-only">可用变动 </span>
            {availableDelta > 0 ? `+${availableDelta}` : availableDelta}
          </strong>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {entry.occurredAt && (
            <time dateTime={entry.occurredAt}>{formatLocal(entry.occurredAt)}</time>
          )}
          {frozenDelta !== 0 && (
            <Badge variant={frozenDelta > 0 ? "warning" : "success"}>
              {frozenDelta > 0 ? `冻结 +${frozenDelta}` : `释放 ${frozenDelta}`}
            </Badge>
          )}
        </div>
        <p className="wrap-anywhere">
          变动后余额 · 可用 {entry.availableBalanceAfter} / 冻结 {entry.frozenBalanceAfter}
        </p>
      </div>
    </li>
  );
}
