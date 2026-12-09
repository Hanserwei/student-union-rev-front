import { UploadOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input, Typography } from "antd";
import { type ChangeEvent, type ReactElement, type ReactNode, useId, useRef } from "react";

/** 仅就绪的预览可提交。读取失败时保留原草稿，供操作者重新导入或编辑。 */
export interface BatchImportDraft {
  text: string;
  status: "ready" | "reading" | "error";
  fileName?: string;
}

interface BatchImportFieldProps {
  label: string;
  fileLabel: string;
  placeholder: string;
  disabled: boolean;
  draft: BatchImportDraft;
  onChange: (draft: BatchImportDraft) => void;
  children: ReactNode;
}

export function BatchImportField({
  label,
  fileLabel,
  placeholder,
  disabled,
  draft,
  onChange,
  children,
}: BatchImportFieldProps): ReactElement {
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const locked = disabled || draft.status === "reading";

  async function readFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || locked) return;
    onChange({ ...draft, status: "reading" });
    try {
      const text = await file.text();
      onChange({ text, status: "ready", fileName: file.name });
    } catch {
      onChange({ ...draft, status: "error" });
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Text type="secondary" className="text-xs">
          {children}
        </Typography.Text>
        <input
          ref={fileInput}
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          aria-label={fileLabel}
          className="hidden"
          disabled={locked}
          onChange={(event) => void readFile(event)}
        />
        <Button
          size="small"
          autoInsertSpace={false}
          disabled={locked}
          loading={draft.status === "reading"}
          icon={<UploadOutlined aria-hidden="true" />}
          onClick={() => fileInput.current?.click()}
        >
          导入 CSV 文件
        </Button>
      </div>
      {draft.fileName && (
        <Typography.Text type="secondary" className="text-xs">
          已载入文件：{draft.fileName}
        </Typography.Text>
      )}
      {draft.status === "error" && (
        <Alert
          type="error"
          showIcon
          title="文件读取失败，已保留原内容。请重新选择文件或编辑后提交。"
        />
      )}
      <Form.Item layout="vertical" label={label} htmlFor={id} className="mb-0!">
        <Input.TextArea
          id={id}
          rows={6}
          disabled={locked}
          placeholder={placeholder}
          value={draft.text}
          onChange={(event) => onChange({ text: event.target.value, status: "ready" })}
        />
      </Form.Item>
    </>
  );
}
