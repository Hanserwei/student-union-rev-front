import { FieldError, Input, Label, Textarea } from "@student-union/ui";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "./context";
import { errorText } from "./field-errors";

interface TextControlProps {
  label: string;
  type?: "text" | "url" | "number";
  step?: number | "any";
  readOnly?: boolean;
  disabled?: boolean;
  multiline?: boolean;
  placeholder?: string;
  hint?: string;
  className?: string;
  inputClassName?: string;
}
export function TextControl({
  label,
  type = "text",
  step,
  multiline,
  readOnly,
  disabled,
  placeholder,
  hint,
  className,
  inputClassName,
}: TextControlProps): ReactElement {
  const id = useId();
  const field = useFieldContext<string>();
  const error = errorText(field.state.meta.errors);
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const props = {
    id,
    name: field.name,
    readOnly,
    disabled,
    placeholder,
    value: field.state.value,
    onBlur: field.handleBlur,
    "aria-invalid": Boolean(error),
    "aria-describedby": describedBy,
  };
  return (
    <div className={`grid content-start gap-1 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea
          {...props}
          className={inputClassName}
          onChange={(e) => field.handleChange(e.target.value)}
        />
      ) : (
        <Input
          {...props}
          className={`${type === "number" ? "tabular-nums" : ""} ${inputClassName ?? ""}`.trim()}
          type={type}
          step={step}
          min={type === "number" ? 0 : undefined}
          onChange={(e) => field.handleChange(e.target.value)}
        />
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
