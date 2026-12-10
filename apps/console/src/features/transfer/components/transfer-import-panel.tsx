import { InboxOutlined, UploadOutlined } from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, ConfigProvider, Form, Typography, Upload } from "antd";
import { type ReactElement, useId, useState } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText, remoteFieldErrors } from "../../../lib/forms/field-errors";
import { ProblemNotice } from "../../../lib/problem-notice";
import { consoleSessionSignal } from "../../../lib/session-requests";
import { submitTransferImport, transferKeys } from "../api/transfer";
import {
  formatTransferBytes,
  TRANSFER_DATASET_LABELS,
  TRANSFER_IMPORT_DATASETS,
  TRANSFER_WRITE_STRATEGY_OPTIONS,
  type TransferImportDataset,
  type TransferJob,
  type TransferWriteStrategy,
  validateImportFile,
} from "../schemas/transfer";
import { TransferImportProgressCard } from "./transfer-import-progress-card";

export interface TransferImportPanelProps {
  defaultDataset?: TransferImportDataset | null | undefined;
  pollIntervalMs?: number | undefined;
  onJobCreated?: (job: TransferJob) => void;
}

interface ImportFormValues {
  dataset: TransferImportDataset;
  writeStrategy: TransferWriteStrategy;
  file: File | null;
}

const datasetOptions = TRANSFER_IMPORT_DATASETS.map((value) => ({
  value,
  label: `${TRANSFER_DATASET_LABELS[value]} (${value})`,
}));

export function TransferImportPanel({
  defaultDataset,
  pollIntervalMs,
  onJobCreated,
}: TransferImportPanelProps): ReactElement {
  const { message } = App.useApp();
  const client = useQueryClient();
  const fileId = useId();
  const [trackedId, setTrackedId] = useState<string>();
  const [submitError, setSubmitError] = useState<unknown>();
  const defaults: ImportFormValues = {
    dataset: defaultDataset ?? "speech-samples",
    writeStrategy: "JDBC_BATCH",
    file: null,
  };
  const form = useEditorForm({
    defaultValues: defaults,
    onSubmit: async ({ value, formApi }) => {
      if (!value.file) return;
      const signal = consoleSessionSignal(client);
      setSubmitError(undefined);
      try {
        const created = await submitTransferImport({
          dataset: value.dataset,
          writeStrategy: value.writeStrategy,
          file: value.file,
          signal,
        });
        signal.throwIfAborted();
        if (created.id) {
          client.setQueryData(transferKeys.job(created.id), created);
          setTrackedId(created.id);
        }
        formApi.resetField("file");
        message.success("导入文件已上传，后台开始处理");
        onJobCreated?.(created);
        await client.invalidateQueries({ queryKey: transferKeys.lists });
      } catch (error) {
        if (signal.aborted) return;
        formApi.setErrorMap({ onSubmit: { fields: remoteFieldErrors(error) } });
        setSubmitError(error);
      }
    },
  });

  return (
    <div className="grid gap-4">
      <Alert
        type="info"
        showIcon
        title="上传 CSV 或 Excel（.xlsx），单文件上限 512 MB"
        description="每张表首行依次为 telegramUserId、statDate、messageCount、sampledAt。CSV 使用 UTF-8 编码，采样时刻使用 ISO-8601。"
      />
      <ProblemNotice error={submitError} />
      <form
        aria-label="上传异步导入文件"
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(busy) => (
            <ConfigProvider componentDisabled={busy}>
              <div className="grid gap-3 sm:grid-cols-2">
                <form.AppField name="dataset">
                  {(field) => <field.SelectControl label="导入数据集" options={datasetOptions} />}
                </form.AppField>
                <form.AppField name="writeStrategy">
                  {(field) => (
                    <field.SelectControl
                      label="批量写入策略"
                      options={[...TRANSFER_WRITE_STRATEGY_OPTIONS]}
                    />
                  )}
                </form.AppField>
              </div>
              <form.Field
                name="file"
                validators={{
                  onChange: ({ value }) => (value ? validateImportFile(value) : undefined),
                }}
              >
                {(field) => {
                  const file = field.state.value;
                  const issue = errorText(field.state.meta.errors);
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
                        accept=".xlsx,.csv"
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
                        onChange={({ fileList }) =>
                          field.handleChange(fileList.at(-1)?.originFileObj ?? null)
                        }
                      >
                        <p className="ant-upload-drag-icon">
                          <InboxOutlined aria-hidden="true" />
                        </p>
                        <p className="ant-upload-text">点击选择或拖拽 .xlsx / .csv 文件到此处</p>
                      </Upload.Dragger>
                      {file && (
                        <Typography.Text type="secondary" className="text-xs">
                          已选文件：{file.name}（{formatTransferBytes(file.size)}）
                        </Typography.Text>
                      )}
                    </Form.Item>
                  );
                }}
              </form.Field>
              <form.Subscribe selector={(state) => Boolean(state.values.file) && state.canSubmit}>
                {(hasFile) => (
                  <div className="flex justify-end">
                    <Button
                      type="primary"
                      htmlType="submit"
                      autoInsertSpace={false}
                      icon={<UploadOutlined aria-hidden="true" />}
                      loading={busy}
                      disabled={!hasFile || busy}
                    >
                      发起异步导入
                    </Button>
                  </div>
                )}
              </form.Subscribe>
            </ConfigProvider>
          )}
        </form.Subscribe>
      </form>
      {trackedId && (
        <TransferImportProgressCard jobId={trackedId} pollIntervalMs={pollIntervalMs} />
      )}
    </div>
  );
}
