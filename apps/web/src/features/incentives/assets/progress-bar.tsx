import type { ReactElement } from "react";

const tones = {
  primary: "bg-border text-primary",
  success: "bg-border text-success",
  metal: "bg-media-scrim-foreground/20 text-warning-soft dark:text-warning-soft-foreground",
};

export function ProgressBar({
  label,
  value,
  max,
  tone = "primary",
}: {
  label: string;
  value: number;
  max: number;
  tone?: keyof typeof tones;
}): ReactElement {
  return (
    <progress
      aria-label={label}
      value={Math.max(0, Math.min(value, max))}
      max={Math.max(1, max)}
      className={`block h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-current [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-current ${tones[tone]}`}
    />
  );
}
