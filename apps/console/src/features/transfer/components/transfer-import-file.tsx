import { InboxOutlined } from "@ant-design/icons";
import { Form, Typography, Upload } from "antd";
import { type ReactElement, useId } from "react";
import { formatTransferBytes } from "../schemas/transfer";

interface TransferImportFileProps {
  bundle: boolean;
  file: File | null;
  issue: string | undefined;
  onChange: (file: File | null) => void;
}

export function TransferImportFile({
  bundle,
  file,
  issue,
  onChange,
}: TransferImportFileProps): ReactElement {
  const fileId = useId();
  return (
    <Form.Item
      layout="vertical"
      label="导入文件"
      htmlFor={fileId}
      validateStatus={issue ? "error" : ""}
      help={issue ? <span id={`${fileId}-error`}>{issue}</span> : undefined}
      className="mb-0!"
    >
      <Upload.Dragger
        id={fileId}
        aria-invalid={Boolean(issue)}
        aria-describedby={issue ? `${fileId}-error` : undefined}
        name="file"
        accept={bundle ? ".zip,.json" : ".xlsx,.csv"}
        maxCount={1}
        fileList={
          file
            ? [
                {
                  uid: file.name,
                  name: file.name,
                  status: issue ? "error" : "done",
                },
              ]
            : []
        }
        // 只在确认提交时由管理客户端携带 CSRF 上传原件。
        beforeUpload={() => false}
        onChange={({ fileList }) => onChange(fileList.at(-1)?.originFileObj ?? null)}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined aria-hidden="true" />
        </p>
        <p className="ant-upload-text">
          点击选择或拖拽 {bundle ? ".zip / .json" : ".xlsx / .csv"} 文件到此处
        </p>
      </Upload.Dragger>
      {file && (
        <Typography.Text type="secondary" className="text-xs">
          已选文件：{file.name}（{formatTransferBytes(file.size)}）
        </Typography.Text>
      )}
    </Form.Item>
  );
}
