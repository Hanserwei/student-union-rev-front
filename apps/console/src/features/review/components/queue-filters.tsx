import type { ReactElement } from "react";

import { CatalogSelect } from "../../../lib/catalog-select";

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
    <CatalogSelect
      label={label}
      value={value ?? ""}
      onChange={(next) => onChange(options.find(([item]) => item === next)?.[0])}
      options={[
        ...(all ? [{ value: "", label: "全部" }] : []),
        ...options.map(([value, label]) => ({ value, label })),
      ]}
    />
  );
}
