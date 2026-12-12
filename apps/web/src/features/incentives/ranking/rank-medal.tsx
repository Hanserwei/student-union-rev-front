import { Crown } from "lucide-react";
import type { ReactElement } from "react";

const finishes = new Map([
  [1, "from-warning-soft to-warning/30 text-warning-soft-foreground ring-warning/35"],
  [
    2,
    "from-surface-elevated to-muted-foreground/25 text-secondary-foreground ring-muted-foreground/30",
  ],
  [
    3,
    "from-destructive-soft to-destructive/25 text-destructive-soft-foreground ring-destructive/25",
  ],
]);

export function RankMedal({ rank }: { rank: number }): ReactElement {
  const finish = finishes.get(rank);
  return (
    <span
      className={`relative grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums ${finish ? `bg-linear-to-br ring-1 ${finish}` : "text-muted-foreground"}`}
    >
      {rank === 1 && (
        <Crown aria-hidden className="absolute -top-2.5 size-3.5 fill-warning-soft text-warning" />
      )}
      <span className="sr-only">第</span>
      {rank}
      <span className="sr-only">名</span>
    </span>
  );
}
