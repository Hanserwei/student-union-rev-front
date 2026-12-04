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
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-medium">
        {title}
        {multiple && (
          <span className="ml-2 font-normal text-xs text-muted-foreground">
            已选 {selected.filter((id) => options.some((item) => item.value === id)).length}
          </span>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((item) => (
          <label
            key={item.value}
            htmlFor={`${groupId}-${item.value}`}
            className="relative flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border px-3.5 text-sm has-checked:border-primary has-checked:bg-accent has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-ring"
          >
            {multiple ? (
              <Checkbox
                id={`${groupId}-${item.value}`}
                aria-label={item.label}
                checked={selected.includes(item.value)}
                onCheckedChange={() => onSelect(item.value)}
              />
            ) : (
              <input
                className="sr-only"
                id={`${groupId}-${item.value}`}
                type="radio"
                name={groupId}
                checked={selected.includes(item.value)}
                onChange={() => onSelect(item.value)}
              />
            )}
            {item.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
