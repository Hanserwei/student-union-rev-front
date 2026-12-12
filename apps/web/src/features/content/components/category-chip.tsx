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
      className="min-h-11 min-w-11 max-w-full shrink-0 truncate rounded-full bg-surface-subtle px-4 text-sm text-secondary-foreground hover:bg-muted focus-visible:-outline-offset-2 active:bg-accent aria-pressed:bg-primary-soft aria-pressed:font-semibold aria-pressed:text-primary-soft-foreground motion-safe:transition-[background-color,scale] motion-safe:active:scale-[0.98]"
    >
      {label}
    </button>
  );
}
