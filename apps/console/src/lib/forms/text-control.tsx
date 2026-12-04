import { FieldError, Input, Label, Textarea } from "@student-union/ui";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "./context";
import { errorText } from "./field-errors";

interface TextControlProps {
  label: string;
  type?: "text" | "url" | "number" | "date" | "datetime-local";
  step?: number | "any";
  readOnly?: boolean;
  multiline?: boolean;
  placeholder?: string;
}
export function TextControl({
  label,
  type = "text",
  step,
  multiline,
  readOnly,
  placeholder,
}: TextControlProps): ReactElement {
  const id = useId();
  const field = useFieldContext<string>();
  const error = errorText(field.state.meta.errors);
  const props = {
    id,
    name: field.name,
    readOnly,
    placeholder,
    value: field.state.value,
    onBlur: field.handleBlur,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };
  return (
    <div className="grid content-start gap-1">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea {...props} onChange={(e) => field.handleChange(e.target.value)} />
      ) : (
        <Input
          {...props}
          className="min-h-11 md:min-h-8"
          type={type}
          step={step ?? (type === "datetime-local" ? "any" : undefined)}
          min={type === "number" ? 0 : undefined}
          onChange={(e) => field.handleChange(e.target.value)}
        />
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
