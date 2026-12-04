import type { ReactElement } from "react";

export function CategoryChip({
  selected,
  onSelect,
  label,
}: {
  selected: boolean;
  onSelect: () => void;
  label: string;
}): ReactElement {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="min-h-11 min-w-11 shrink-0 whitespace-nowrap rounded-full border border-border bg-card px-3 text-sm active:bg-accent aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-primary"
    >
      {label}
    </button>
  );
}
