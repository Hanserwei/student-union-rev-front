import { FieldError, Label, Switch } from "@student-union/ui";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "./context";
import { errorText } from "./field-errors";

export function ToggleControl({ label }: { label: string }): ReactElement {
  const field = useFieldContext<boolean>();
  const id = useId();
  const issue = errorText(field.state.meta.errors);
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <Switch
          id={id}
          checked={field.state.value}
          onCheckedChange={(value) => field.handleChange(value)}
          onBlur={field.handleBlur}
          aria-describedby={issue ? `${id}-error` : undefined}
        />
      </div>
      <FieldError id={`${id}-error`}>{issue}</FieldError>
    </div>
  );
}
