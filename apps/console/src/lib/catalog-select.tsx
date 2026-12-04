import { Label, Select } from "@student-union/ui";
import { type ReactElement, useId } from "react";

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
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Select
        id={id}
        options={options}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
      />
    </div>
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
