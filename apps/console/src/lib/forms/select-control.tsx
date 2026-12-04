import { FieldError, Label } from "@student-union/ui";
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
      <select
        id={id}
        name={field.name}
        className="min-h-11 rounded-md border border-input bg-background px-2 text-base md:min-h-8 md:text-sm"
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        aria-invalid={Boolean(issue)}
        aria-describedby={issue ? `${id}-error` : undefined}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <FieldError id={`${id}-error`}>{issue}</FieldError>
    </div>
  );
}
