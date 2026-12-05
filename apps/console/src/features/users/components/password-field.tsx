import { Form, Input } from "antd";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "../../../lib/forms/context";
import { errorText } from "../../../lib/forms/field-errors";

export function PasswordField({ label }: { label: string }): ReactElement {
  const id = useId();
  const field = useFieldContext<string>();
  const issue = errorText(field.state.meta.errors);

  return (
    <Form.Item
      layout="vertical"
      label={label}
      htmlFor={id}
      className="mb-0!"
      validateStatus={issue ? "error" : ""}
      {...(issue ? { help: <span id={`${id}-error`}>{issue}</span> } : {})}
    >
      <Input.Password
        id={id}
        autoComplete="new-password"
        value={field.state.value}
        status={issue ? "error" : ""}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        aria-invalid={Boolean(issue)}
        {...(issue ? { "aria-describedby": `${id}-error` } : {})}
      />
    </Form.Item>
  );
}
