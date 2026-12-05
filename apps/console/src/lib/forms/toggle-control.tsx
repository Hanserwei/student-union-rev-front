import { Form, Switch } from "antd";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "./context";
import { errorText } from "./field-errors";

export function ToggleControl({
  label,
  fieldLabel,
}: {
  label: string;
  /** 多列竖向表单中使用，与相邻输入框对齐高度与顶部标签。 */
  fieldLabel?: string;
}): ReactElement {
  const field = useFieldContext<boolean>();
  const id = useId();
  const issue = errorText(field.state.meta.errors);
  const content = (
    <div
      className={
        fieldLabel
          ? "flex h-8 items-center justify-between gap-3 rounded-md border border-[var(--ant-color-border)] px-3"
          : "flex items-center justify-between gap-3"
      }
    >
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
  );
  return (
    <Form.Item
      {...(fieldLabel ? { layout: "vertical" as const, label: fieldLabel } : {})}
      className="mb-0!"
      validateStatus={issue ? "error" : ""}
      {...(issue ? { help: <span id={`${id}-error`}>{issue}</span> } : {})}
    >
      {content}
    </Form.Item>
  );
}
