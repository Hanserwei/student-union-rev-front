import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
import { Check, LockKeyhole } from "lucide-react";
import type { ReactElement } from "react";
import { BadgeIcon } from "./badge-icon";
import { ProgressBar } from "./progress-bar";

export function BadgeTile({
  badge,
}: {
  badge: components["schemas"]["BadgeProgress"];
}): ReactElement {
  const { unlocked, requiredReputation, remainingReputation } = badge;
  const title = badge.name || badge.code || "会员徽章";
  const State = unlocked ? Check : LockKeyhole;
  return (
    <li
      className={`flex min-w-0 flex-col items-center gap-2 rounded-2xl px-3 py-5 text-center ${unlocked ? "bg-linear-to-b from-warning-soft/70 to-surface-subtle" : "bg-surface-subtle"}`}
    >
      <BadgeIcon iconKey={badge.iconKey} unlocked={unlocked} />
      <h2 className="mt-1 text-base leading-snug font-semibold wrap-anywhere">{title}</h2>
      <Badge variant={unlocked ? "warning" : "secondary"}>
        <State size={12} aria-hidden />
        {unlocked ? "已解锁" : "未解锁"}
      </Badge>
      {badge.description && (
        <p className="text-xs leading-relaxed text-muted-foreground wrap-anywhere">
          {badge.description}
        </p>
      )}
      <p className="mt-auto pt-2 text-xs text-muted-foreground tabular-nums wrap-anywhere">
        所需信誉 {requiredReputation}
        {!unlocked && ` · 还需 ${remainingReputation}`}
      </p>
      {!unlocked && (
        <ProgressBar
          label={`${title}解锁进度`}
          value={requiredReputation - remainingReputation}
          max={requiredReputation}
        />
      )}
    </li>
  );
}
