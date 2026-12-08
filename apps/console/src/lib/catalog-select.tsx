import { InfoCircleOutlined } from "@ant-design/icons";
import { Form, Select } from "antd";
import { type ReactElement, useId } from "react";

interface CatalogSelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
  tooltip?: string;
}

export function CatalogSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  tooltip,
}: CatalogSelectProps): ReactElement {
  const id = useId();
  const hasEmptyOption = options.some((option) => option.value === "");
  const selectValue = value === "" && !hasEmptyOption ? undefined : value;
  return (
    <Form.Item
      layout="vertical"
      label={label}
      htmlFor={id}
      className="mb-0! min-w-[min(8rem,100%)]"
      {...(tooltip
        ? {
            tooltip: {
              title: tooltip,
              icon: <InfoCircleOutlined aria-hidden="true" />,
            },
          }
        : {})}
    >
      <Select<string>
        id={id}
        className="w-full"
        options={options}
        {...(selectValue !== undefined ? { value: selectValue } : {})}
        disabled={Boolean(disabled)}
        showSearch={{ optionFilterProp: "label" }}
        onChange={(next) => onChange(next)}
      />
    </Form.Item>
  );
}

export function selectOptions(
  labels: Record<string, string>,
  placeholder?: string,
): { value: string; label: string }[] {
  return [
    ...(placeholder ? [{ value: "", label: placeholder }] : []),
    ...Object.entries(labels).map(([value, label]) => ({ value, label })),
  ];
}
