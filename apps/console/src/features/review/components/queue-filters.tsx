import type { ReactElement } from "react";

type Choice<Value extends string> = readonly [Value, string];
interface FilterSelectProps<Value extends string> {
  label: string;
  value: Value | undefined;
  options: readonly Choice<Value>[];
  onChange: (value: Value | undefined) => void;
  all?: boolean;
}
export function FilterSelect<Value extends string>({
  label,
  value,
  options,
  onChange,
  all,
}: FilterSelectProps<Value>): ReactElement {
  return (
    <label className="grid gap-1 text-xs text-muted-foreground">
      {label}
      <select
        className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
        value={value ?? ""}
        onChange={(e) => onChange(options.find(([v]) => v === e.target.value)?.[0])}
      >
        {all && <option value="">全部</option>}
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
