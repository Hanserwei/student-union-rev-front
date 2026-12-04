import { Award, Crown, HandHeart, type LucideIcon, ShieldCheck, Sprout } from "lucide-react";
import type { ReactElement } from "react";

const icons = new Map<string, LucideIcon>([
  ["member", Sprout],
  ["contributor", HandHeart],
  ["trusted", ShieldCheck],
  ["veteran", Crown],
]);

export function BadgeIcon({
  iconKey,
  className,
}: {
  iconKey: string | undefined;
  className: string;
}): ReactElement {
  const Icon = icons.get(iconKey ?? "") ?? Award;
  return <Icon aria-hidden="true" className={className} />;
}
