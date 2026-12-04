import { FieldError, Input, Label } from "@student-union/ui";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "../../../lib/forms/context";
import { errorText } from "../../../lib/forms/field-errors";

export function PasswordField({ label }: { label: string }): ReactElement {
  const id = useId(),
    field = useFieldContext<string>(),
    issue = errorText(field.state.meta.errors);
  return (
    <div className="grid gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        autoComplete="new-password"
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        aria-invalid={Boolean(issue)}
        aria-describedby={issue ? `${id}-error` : undefined}
      />
      <FieldError id={`${id}-error`}>{issue}</FieldError>
    </div>
  );
}
