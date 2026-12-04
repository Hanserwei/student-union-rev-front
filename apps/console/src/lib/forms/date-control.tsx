import { DatePicker, DateTimePicker, FieldError, Label } from "@student-union/ui";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "./context";
import { errorText } from "./field-errors";

interface DateControlProps {
  label: string;
  timeZone: "UTC" | "local";
  dateOnly?: boolean;
}

export function DateControl({ label, timeZone, dateOnly }: DateControlProps): ReactElement {
  const id = useId();
  const field = useFieldContext<string>();
  const error = errorText(field.state.meta.errors);
  const Picker = dateOnly ? DatePicker : DateTimePicker;
  return (
    <div className="grid min-w-0 content-start gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Picker
        id={id}
        name={field.name}
        timeZone={timeZone}
        value={field.state.value}
        onValueChange={field.handleChange}
        onBlur={field.handleBlur}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
