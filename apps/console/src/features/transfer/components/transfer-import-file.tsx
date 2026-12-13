import { DeleteOutlined, InboxOutlined } from "@ant-design/icons";
import { App, Button, Form, Tag, Typography, Upload } from "antd";
import { type ReactElement, useId } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import {
  appendImportFiles,
  importFileKey,
  MAX_IMPORT_FILES,
  type UploadStates,
} from "../schemas/import-queue";
import {
  formatTransferBytes,
  TRANSFER_IMPORT_DATASET_META,
  type TransferImportDataset,
  validateImportFile,
} from "../schemas/transfer";

interface TransferImportFileProps {
  dataset: TransferImportDataset;
  files: readonly File[];
  states: UploadStates;
  issue: string;
  onChange: (files: File[]) => void;
}

const statusTags = {
  pending: ["待上传", "default"],
  uploading: ["上传中", "processing"],
  queued: ["已入队", "success"],
  waiting: ["队列等待", "warning"],
  failed: ["失败", "error"],
} as const;

export function TransferImportFile({
  dataset,
  files,
  states,
  issue,
  onChange,
}: TransferImportFileProps): ReactElement {
  const fileId = useId();
  const { message } = App.useApp();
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
      <div className="grid min-w-0 gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Upload.Dragger
            id={fileId}
            aria-invalid={Boolean(issue)}
            aria-describedby={issue ? `${fileId}-error` : undefined}
            classNames={{ root: "min-w-0 flex-1" }}
            name="file"
            accept={{ format: extensions.join(","), filter: "native" }}
            multiple
            showUploadList={false}
            beforeUpload={(file, selected) => {
              // Dragger 对同一批原件逐个回调，只合并一次。拖入的无效文件也要在清单里指出原因。
              if (file === selected[0]) {
                const next = appendImportFiles(files, selected);
                if (next.overflow) {
                  message.warning(
                    `每批最多 ${MAX_IMPORT_FILES} 个文件，本次有 ${next.overflow} 个文件未添加。`,
                  );
                }
                if (next.files.length !== files.length) onChange(next.files);
              }
              return Upload.LIST_IGNORE;
            }}
          >
            <div className="flex items-center justify-center gap-2">
              <InboxOutlined
                aria-hidden="true"
                className="shrink-0 text-2xl text-[var(--ant-color-primary)]"
              />
              <div>
                <div>点击选择或拖拽 {extensions.join(" / ")} 文件到此处</div>
                <Typography.Text type="secondary" className="text-xs tabular-nums">
                  {files.length
                    ? `已选 ${files.length} / ${MAX_IMPORT_FILES} 个`
                    : `可分次多选，最多 ${MAX_IMPORT_FILES} 个文件`}
                  ，按文件名顺序上传
                </Typography.Text>
              </div>
            </div>
          </Upload.Dragger>
          {files.length > 0 && (
            <Button size="small" className="touch-target" onClick={() => onChange([])}>
              清空全部
            </Button>
          )}
        </div>
        {files.length > 0 && (
          <ol
            aria-label="已选文件"
            className="scrollbar-thin m-0 grid max-h-48 min-w-0 gap-1 overflow-y-auto p-0 tabular-nums"
          >
            {files.map((file, index) => {
              const key = importFileKey(file);
              const state = states.get(key);
              const invalid = validateImportFile(file, dataset);
              const [label, color] = statusTags[invalid ? "failed" : (state?.status ?? "pending")];
              return (
                <li key={key} className="grid min-w-0 gap-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <Typography.Text type="secondary" className="w-5 shrink-0 text-right">
                      {index + 1}
                    </Typography.Text>
                    <span className="min-w-0 flex-1 truncate" title={file.name}>
                      {file.name}
                    </span>
                    <Typography.Text type="secondary" className="whitespace-nowrap text-xs">
                      {formatTransferBytes(file.size)}
                    </Typography.Text>
                    <Tag color={color} variant="filled">
                      {label}
                    </Tag>
                    <Button
                      size="small"
                      type="text"
                      aria-label={`移除文件 ${file.name}`}
                      className="touch-target shrink-0"
                      icon={<DeleteOutlined aria-hidden="true" />}
                      onClick={() => onChange(files.filter((item) => item !== file))}
                    />
                  </div>
                  {invalid && (
                    <Typography.Text type="danger" className="pl-7">
                      {invalid}
                    </Typography.Text>
                  )}
                  {state?.status === "failed" && <ProblemNotice error={state.error} />}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Form.Item>
  );
}
