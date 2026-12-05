import { Checkbox, Form } from "antd";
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
    <Form.Item
      className="mb-0!"
      validateStatus={error ? "error" : ""}
      {...(error ? { help: <span id={`${id}-error`}>{error}</span> } : {})}
    >
      <Checkbox
        id={id}
        checked={value}
        aria-checked={value}
        disabled={Boolean(disabled)}
        {...(error ? { "aria-describedby": `${id}-error` } : {})}
        onChange={(event) => change(event.target.checked)}
      >
        {label}
      </Checkbox>
    </Form.Item>
  );
}
