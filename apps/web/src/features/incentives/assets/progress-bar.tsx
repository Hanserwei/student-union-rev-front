import type { ReactElement } from "react";

export function ProgressBar({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}): ReactElement {
  return (
    <progress
      aria-label={label}
      value={Math.max(0, Math.min(value, max))}
      max={Math.max(1, max)}
      className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted accent-primary [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
    />
  );
}
