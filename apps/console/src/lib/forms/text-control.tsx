import { Form, Input } from "antd";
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
  const commonProps = {
    id,
    name: field.name,
    readOnly: Boolean(readOnly),
    disabled: Boolean(disabled),
    ...(placeholder !== undefined ? { placeholder } : {}),
    value: field.state.value,
    status: error ? ("error" as const) : ("" as const),
    onBlur: field.handleBlur,
    "aria-invalid": Boolean(error),
    ...(describedBy !== undefined ? { "aria-describedby": describedBy } : {}),
  };
  return (
    <Form.Item
      layout="vertical"
      label={label}
      htmlFor={id}
      className={`mb-0! ${className ?? ""}`.trim()}
      validateStatus={error ? "error" : ""}
      {...(error ? { help: <span id={`${id}-error`}>{error}</span> } : {})}
      {...(!error && hint ? { extra: <span id={`${id}-hint`}>{hint}</span> } : {})}
    >
      {multiline ? (
        <Input.TextArea
          {...commonProps}
          autoSize={{ minRows: 3, maxRows: 8 }}
          {...(inputClassName !== undefined ? { className: inputClassName } : {})}
          onChange={(e) => field.handleChange(e.target.value)}
        />
      ) : (
        <Input
          {...commonProps}
          className={`${type === "number" ? "tabular-nums" : ""} ${inputClassName ?? ""}`.trim()}
          type={type}
          {...(step !== undefined ? { step } : {})}
          {...(type === "number" ? { min: 0 } : {})}
          onChange={(e) => field.handleChange(e.target.value)}
        />
      )}
    </Form.Item>
  );
}
