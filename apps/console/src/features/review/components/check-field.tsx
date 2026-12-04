import { Checkbox, FieldError, Label } from "@student-union/ui";
import { type ReactElement, useId } from "react";
import { errorText } from "../../../lib/forms/field-errors";

interface CheckProps {
  label: string;
  value: boolean;
  change: (v: boolean) => void;
  errors: readonly unknown[];
  disabled?: boolean;
}
export function CheckField({ label, value, change, errors, disabled }: CheckProps): ReactElement {
  const id = useId();
  const error = errorText(errors);
  return (
    <div>
      <div className="flex items-center gap-2">
        <Checkbox
          id={id}
          checked={value}
          onCheckedChange={(v) => change(v)}
          disabled={disabled}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Label htmlFor={id}>{label}</Label>
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
