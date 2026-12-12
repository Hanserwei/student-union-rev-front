import { Checkbox } from "@student-union/ui";
import { type ReactElement, useId } from "react";

interface FilterOptionsProps {
  title: string;
  options: readonly { value: string; label: string }[];
  selected: readonly string[];
  multiple?: boolean;
  onSelect: (value: string) => void;
}

export function FilterOptions({
  title,
  options,
  selected,
  multiple,
  onSelect,
}: FilterOptionsProps): ReactElement {
  const groupId = useId();
  const count = options.filter((option) => option.value && selected.includes(option.value)).length;
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-sm font-semibold wrap-anywhere">
        {title}
        {(multiple || count > 0) && (
          <span
            className={`ml-2 text-xs font-medium tabular-nums ${count ? "text-primary" : "text-muted-foreground"}`}
          >
            已选 {count}
          </span>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((item) => (
          <label
            key={item.value}
            htmlFor={`${groupId}-${item.value}`}
            className={`relative flex min-h-11 min-w-11 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full px-3.5 py-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-ring motion-safe:transition-[background-color,scale] motion-safe:active:scale-[0.98] ${
              selected.includes(item.value)
                ? "bg-primary-soft font-medium text-primary-soft-foreground"
                : "bg-surface-subtle text-secondary-foreground hover:bg-muted"
            }`}
          >
            {multiple ? (
              <Checkbox
                id={`${groupId}-${item.value}`}
                className="size-4 rounded-full"
                aria-label={item.label}
                checked={selected.includes(item.value)}
                onCheckedChange={() => onSelect(item.value)}
              />
            ) : (
              <input
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                id={`${groupId}-${item.value}`}
                type="radio"
                name={groupId}
                checked={selected.includes(item.value)}
                onChange={() => onSelect(item.value)}
              />
            )}
            <span className="wrap-anywhere">{item.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
