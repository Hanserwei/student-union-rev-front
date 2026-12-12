import type { GarageSearch } from "../schemas/browse";

export function filterCount(search: GarageSearch): number {
  return (
    Number(Boolean(search.districtId)) +
    Number(Boolean(search.availability)) +
    Number(Boolean(search.quickTagCode)) +
    (search.tagIds?.length ?? 0)
  );
}

export function pillClass(selected: boolean): string {
  const color = selected
    ? "bg-foreground text-background hover:bg-foreground/90 hover:text-background active:bg-foreground/85"
    : "bg-surface-subtle text-secondary-foreground hover:bg-muted";
  return `min-h-11 max-w-56 gap-1.5 rounded-full px-3.5 text-[13px] ${color}`;
}
