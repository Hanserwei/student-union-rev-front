import { Form } from "antd";
import { type ReactElement, useId } from "react";
import { ConsoleDatePicker } from "../date-picker";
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
  return (
    <Form.Item
      layout="vertical"
      label={label}
      htmlFor={id}
      className="mb-0! min-w-0"
      validateStatus={error ? "error" : ""}
      {...(error ? { help: <span id={`${id}-error`}>{error}</span> } : {})}
    >
      <ConsoleDatePicker
        id={id}
        name={field.name}
        timeZone={timeZone}
        dateOnly={dateOnly}
        value={field.state.value}
        onValueChange={field.handleChange}
        onBlur={field.handleBlur}
        status={error ? "error" : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
    </Form.Item>
  );
}
