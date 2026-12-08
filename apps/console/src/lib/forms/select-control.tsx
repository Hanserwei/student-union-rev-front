import { Form, Select } from "antd";
import { type ReactElement, useId } from "react";
import { useFieldContext } from "./context";
import { errorText } from "./field-errors";

export function SelectControl({
  label,
  options,
}: {
  label: string;
  options: { value: string; label: string }[];
}): ReactElement {
  const field = useFieldContext<string>();
  const id = useId();
  const issue = errorText(field.state.meta.errors);
  const hasEmptyOption = options.some((option) => option.value === "");
  const selectValue = field.state.value === "" && !hasEmptyOption ? undefined : field.state.value;
  return (
    <Form.Item
      layout="vertical"
      label={label}
      htmlFor={id}
      className="mb-0! min-w-[min(8rem,100%)]"
      validateStatus={issue ? "error" : ""}
      {...(issue ? { help: <span id={`${id}-error`}>{issue}</span> } : {})}
    >
      <Select<string>
        id={id}
        className="w-full"
        options={options}
        {...(selectValue !== undefined ? { value: selectValue } : {})}
        showSearch={{ optionFilterProp: "label" }}
        status={issue ? "error" : ""}
        onBlur={field.handleBlur}
        onChange={(next) => field.handleChange(next)}
        aria-invalid={Boolean(issue)}
        {...(issue ? { "aria-describedby": `${id}-error` } : {})}
      />
    </Form.Item>
  );
}
