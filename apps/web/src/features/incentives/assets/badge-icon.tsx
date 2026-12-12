import { Award, Crown, HandHeart, type LucideIcon, ShieldCheck, Sprout, Star } from "lucide-react";
import type { ReactElement } from "react";

const icons = new Map<string, LucideIcon>([
  ["member", Sprout],
  ["contributor", HandHeart],
  ["trusted", ShieldCheck],
  ["veteran", Crown],
  ["star", Star],
]);

const finishes = {
  jade: "from-success-soft to-success/30 text-success-soft-foreground ring-success/35",
  rose: "from-primary-soft to-primary/30 text-primary-soft-foreground ring-primary/35",
  gold: "from-warning-soft to-warning/35 text-warning-soft-foreground ring-warning/40",
};

export function BadgeIcon({
  iconKey,
  unlocked,
}: {
  iconKey: string | undefined;
  unlocked?: boolean;
}): ReactElement {
  const Icon = icons.get(iconKey ?? "") ?? Award;
  if (unlocked === undefined) return <Icon aria-hidden className="size-4 shrink-0" />;
  const finish =
    iconKey === "member"
      ? finishes.jade
      : iconKey === "contributor"
        ? finishes.rose
        : finishes.gold;
  return (
    <span
      aria-hidden
      className={`relative grid size-16 place-items-center rounded-full ${
        unlocked
          ? `bg-linear-to-br shadow-card ring-1 ${finish}`
          : "border border-dashed border-muted-foreground/45 text-muted-foreground"
      }`}
    >
      <span
        className={`grid size-13 place-items-center rounded-full ${unlocked ? "bg-linear-to-br from-highlight to-transparent ring-1 ring-current/20" : "bg-muted"}`}
      >
        <Icon className="size-7" strokeWidth={unlocked ? 2 : 1.5} />
      </span>
    </span>
  );
}
