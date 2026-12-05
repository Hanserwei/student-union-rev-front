import { Form, Switch } from "antd";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "./context";
import { errorText } from "./field-errors";

export function ToggleControl({ label }: { label: string }): ReactElement {
  const field = useFieldContext<boolean>();
  const id = useId();
  const issue = errorText(field.state.meta.errors);
  return (
    <Form.Item
      className="mb-0!"
      validateStatus={issue ? "error" : ""}
      {...(issue ? { help: <span id={`${id}-error`}>{issue}</span> } : {})}
    >
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="cursor-pointer text-sm">
          {label}
        </label>
        <Switch
          id={id}
          checked={field.state.value}
          onChange={(value) => {
            field.handleChange(value);
            field.handleBlur();
          }}
          {...(issue ? { "aria-describedby": `${id}-error` } : {})}
        />
      </div>
    </Form.Item>
  );
}
