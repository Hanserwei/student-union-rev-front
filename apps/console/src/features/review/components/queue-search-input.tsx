import { Form, Input } from "antd";
import { type ReactElement, useId, useState } from "react";

const UUID_PATTERN = /^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$/;

interface SearchInputProps {
  label: string;
  value: string | undefined;
  onSubmit: (value: string | undefined) => void;
  uuid?: boolean;
}

export function QueueSearchInput({ label, value, onSubmit, uuid }: SearchInputProps): ReactElement {
  const id = useId();
  const [draft, setDraft] = useState<{ source: string | undefined; text: string }>({
    source: value,
    text: value ?? "",
  });
  const [invalid, setInvalid] = useState(false);

  const currentText = draft.source === value ? draft.text : (value ?? "");

  function submit(raw: string): void {
    const trimmed = raw.trim();
    if (uuid && trimmed && !UUID_PATTERN.test(trimmed)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onSubmit(trimmed || undefined);
  }

  return (
    <Form.Item
      layout="vertical"
      label={label}
      htmlFor={id}
      className="mb-0! min-w-56"
      validateStatus={invalid ? "error" : ""}
      {...(invalid ? { help: "请输入完整的档案 UUID" } : {})}
    >
      <Input.Search
        id={id}
        name="q"
        value={currentText}
        enterButton="查询"
        allowClear
        status={invalid ? "error" : ""}
        {...(uuid ? { title: "请输入完整的档案 UUID" } : {})}
        onChange={(event) => {
          setInvalid(false);
          setDraft({ source: value, text: event.target.value });
        }}
        onSearch={(next) => submit(next)}
      />
    </Form.Item>
  );
}
