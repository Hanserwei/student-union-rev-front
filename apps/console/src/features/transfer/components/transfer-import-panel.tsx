import { UploadOutlined } from "@ant-design/icons";
import { useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, ConfigProvider, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText, remoteFieldErrors } from "../../../lib/forms/field-errors";
import { ProblemNotice } from "../../../lib/problem-notice";
import { consoleSessionSignal } from "../../../lib/session-requests";
import { submitTransferImport, transferKeys } from "../api/transfer";
import {
  TRANSFER_DATASET_LABELS,
  TRANSFER_IMPORT_DATASETS,
  TRANSFER_WRITE_STRATEGY_OPTIONS,
  type TransferImportDataset,
  type TransferJob,
  type TransferWriteStrategy,
  validateImportFile,
} from "../schemas/transfer";
import { TransferImportFile } from "./transfer-import-file";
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
  dryRun: boolean;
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
  const [trackedId, setTrackedId] = useState<string>();
  const [submitError, setSubmitError] = useState<unknown>();
  const defaults: ImportFormValues = {
    dataset: defaultDataset ?? "speech-samples",
    writeStrategy: "JDBC_BATCH",
    file: null,
    dryRun: true,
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
          ...(value.dataset === "catalog-bundle"
            ? { bundleOptions: { dryRun: value.dryRun } }
            : { writeStrategy: value.writeStrategy }),
          file: value.file,
          signal,
        });
        signal.throwIfAborted();
        if (created.id) {
          client.setQueryData(transferKeys.job(created.id), created);
          setTrackedId(created.id);
        }
        const preview = value.dataset === "catalog-bundle" && value.dryRun;
        if (!preview) {
          formApi.resetField("file");
          formApi.resetField("dryRun");
        }
        message.success(preview ? "预检任务已提交" : "导入文件已上传，后台开始处理");
        onJobCreated?.(created);
        await client.invalidateQueries({ queryKey: transferKeys.lists });
      } catch (error) {
        if (signal.aborted) return;
        formApi.setErrorMap({ onSubmit: { fields: remoteFieldErrors(error) } });
        setSubmitError(error);
      }
    },
  });

  const dataset = useStore(form.store, (state) => state.values.dataset);
  const dryRun = useStore(form.store, (state) => state.values.dryRun);
  const bundle = dataset === "catalog-bundle";

  return (
    <div className="grid gap-4">
      {bundle ? (
        <Alert
          type="info"
          showIcon
          title="上传 ZIP 资料包或 JSON 清单，单文件上限 512 MB"
          description={
            <>
              ZIP 根目录需包含 manifest.json，媒体放在 assets/
              下。按清单指定的城市和媒体策略导入，重复编号会跳过。草稿需人工核验后才能发布。{" "}
              <Typography.Link
                href="/api/v1/admin/data-transfer/templates/catalog-bundle"
                download="manifest.json"
              >
                下载清单模板
              </Typography.Link>
            </>
          }
        />
      ) : (
        <Alert
          type="info"
          showIcon
          title="上传 CSV 或 Excel（.xlsx），单文件上限 512 MB"
          description="每张表首行依次为 telegramUserId、statDate、messageCount、sampledAt。CSV 使用 UTF-8 编码，采样时刻使用 ISO-8601。"
        />
      )}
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
                <form.AppField
                  name="dataset"
                  listeners={{
                    onChange: () => {
                      form.resetField("file");
                      form.resetField("dryRun");
                      setSubmitError(undefined);
                    },
                  }}
                >
                  {(field) => <field.SelectControl label="导入数据集" options={datasetOptions} />}
                </form.AppField>
                {bundle ? (
                  <form.AppField name="dryRun">
                    {(field) => (
                      <field.ToggleControl fieldLabel="任务模式" label="只预检，不写入数据" />
                    )}
                  </form.AppField>
                ) : (
                  <form.AppField name="writeStrategy">
                    {(field) => (
                      <field.SelectControl
                        label="批量写入策略"
                        options={[...TRANSFER_WRITE_STRATEGY_OPTIONS]}
                      />
                    )}
                  </form.AppField>
                )}
              </div>
              <form.Field
                name="file"
                validators={{
                  onChange: ({ value }) => (value ? validateImportFile(value, dataset) : undefined),
                }}
              >
                {(field) => (
                  <TransferImportFile
                    bundle={bundle}
                    file={field.state.value}
                    issue={errorText(field.state.meta.errors)}
                    onChange={field.handleChange}
                  />
                )}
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
                      {bundle ? (dryRun ? "发起预检" : "导入为待核验草稿") : "发起异步导入"}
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
