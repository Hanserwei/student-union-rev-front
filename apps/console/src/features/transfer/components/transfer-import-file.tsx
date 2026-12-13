import { DeleteOutlined, InboxOutlined } from "@ant-design/icons";
import { Button, Form, Upload } from "antd";
import { type ReactElement, useId } from "react";
import {
  formatTransferBytes,
  TRANSFER_IMPORT_DATASET_META,
  type TransferImportDataset,
} from "../schemas/transfer";

interface TransferImportFileProps {
  dataset: TransferImportDataset;
  file: File | null;
  issue: string | undefined;
  onChange: (file: File | null) => void;
}

export function TransferImportFile({
  dataset,
  file,
  issue,
  onChange,
}: TransferImportFileProps): ReactElement {
  const fileId = useId();
  const { extensions } = TRANSFER_IMPORT_DATASET_META[dataset];
  return (
    <Form.Item
      layout="vertical"
      label="导入文件"
      htmlFor={fileId}
      validateStatus={issue ? "error" : ""}
      help={issue ? <span id={`${fileId}-error`}>{issue}</span> : undefined}
      className="mb-0! min-w-0"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Upload.Dragger
          id={fileId}
          aria-invalid={Boolean(issue)}
          aria-describedby={issue ? `${fileId}-error` : undefined}
          classNames={{ root: "min-w-0 flex-1" }}
          name="file"
          accept={extensions.join(",")}
          maxCount={1}
          showUploadList={false}
          beforeUpload={(selected) => {
            // 原件只由表单持有，确认后再经 adminClient 携带 CSRF 上传。
            onChange(selected);
            return Upload.LIST_IGNORE;
          }}
        >
          <div className="flex items-center justify-center gap-2">
            <InboxOutlined
              aria-hidden="true"
              className="shrink-0 text-2xl text-[var(--ant-color-primary)]"
            />
            {file ? (
              <div className="flex min-w-0 flex-wrap justify-center gap-x-1">
                <span className="break-all tabular-nums">
                  已选文件：{file.name}（{formatTransferBytes(file.size)}）
                </span>
                <span className="whitespace-nowrap text-[var(--ant-color-link)]">点击替换</span>
              </div>
            ) : (
              <span>点击选择或拖拽 {extensions.join(" / ")} 文件到此处</span>
            )}
          </div>
        </Upload.Dragger>
        {file && (
          <Button
            aria-label="移除文件"
            className="touch-target shrink-0"
            icon={<DeleteOutlined aria-hidden="true" />}
            onClick={() => onChange(null)}
          />
        )}
      </div>
    </Form.Item>
  );
}
