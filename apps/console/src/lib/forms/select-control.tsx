import { FieldError, Label, Select } from "@student-union/ui";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "./context";
import { errorText } from "./field-errors";

export function SelectControl({
  label,
  options,
}: {
  label: string;
  options: { value: string; label: string }[];
}): ReactElement {
  const field = useFieldContext<string>();
  const id = useId();
  const issue = errorText(field.state.meta.errors);
  return (
    <div className="grid content-start gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Select
        id={id}
        name={field.name}
        options={options}
        value={field.state.value}
        onBlur={field.handleBlur}
        onValueChange={field.handleChange}
        aria-invalid={Boolean(issue)}
        aria-describedby={issue ? `${id}-error` : undefined}
      />
      <FieldError id={`${id}-error`}>{issue}</FieldError>
    </div>
  );
}
