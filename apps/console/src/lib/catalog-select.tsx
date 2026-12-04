import type { ReactElement } from "react";

interface CatalogSelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}
export function CatalogSelect({
  label,
  value,
  options,
  onChange,
  disabled,
}: CatalogSelectProps): ReactElement {
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <select
        className="h-(--control-height) min-h-11 min-w-0 rounded-md border border-input bg-background px-2 text-base md:min-h-8 md:text-sm"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option value={o.value} key={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
export function selectOptions(
  labels: Record<string, string>,
  placeholder?: string,
): { value: string; label: string }[] {
  return [
    ...(placeholder ? [{ value: "", label: placeholder }] : []),
    ...Object.entries(labels).map(([value, label]) => ({ value, label })),
  ];
}
