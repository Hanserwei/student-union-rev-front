import { DownloadOutlined, UploadOutlined } from "@ant-design/icons";
import { useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, ConfigProvider, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText, remoteFieldErrors } from "../../../lib/forms/field-errors";
import { ProblemNotice } from "../../../lib/problem-notice";
import { consoleSessionSignal } from "../../../lib/session-requests";
import { downloadTransferTemplate, submitTransferImport, transferKeys } from "../api/transfer";
import { bundleOptions, importDefaults } from "../schemas/import-form";
import {
  TRANSFER_DATASET_LABELS,
  TRANSFER_IMPORT_DATASET_META,
  TRANSFER_IMPORT_DATASETS,
  TRANSFER_WRITE_STRATEGY_OPTIONS,
  type TransferImportDataset,
  type TransferJob,
  validateImportFile,
} from "../schemas/transfer";
import { TransferBundleFields } from "./transfer-bundle-fields";
import { TransferImportFile } from "./transfer-import-file";
import { TransferImportProgressCard } from "./transfer-import-progress-card";

export interface TransferImportPanelProps {
  defaultDataset?: TransferImportDataset | null | undefined;
  pollIntervalMs?: number | undefined;
  onJobCreated?: (job: TransferJob) => void;
}

const datasetOptions = TRANSFER_IMPORT_DATASETS.map((value) => ({
  value,
  label: `${TRANSFER_DATASET_LABELS[value]} (${value})`,
}));

// 仅在新任务挂载时将进度带入视口，轮询更新时保留管理员当前的阅读位置。
function revealProgress(element: HTMLDivElement | null): void {
  element?.scrollIntoView?.({ block: "nearest" });
}

export function TransferImportPanel({
  defaultDataset,
  pollIntervalMs,
  onJobCreated,
}: TransferImportPanelProps): ReactElement {
  const { message } = App.useApp();
  const client = useQueryClient();
  const [trackedId, setTrackedId] = useState<string>();
  const [submitError, setSubmitError] = useState<unknown>();
  const form = useEditorForm({
    defaultValues: { ...importDefaults, dataset: defaultDataset ?? importDefaults.dataset },
    onSubmit: async ({ value, formApi }) => {
      if (!value.file) return;
      const signal = consoleSessionSignal(client);
      setSubmitError(undefined);
      try {
        const created = await submitTransferImport({
          ...(value.dataset === "catalog-bundle"
            ? { dataset: value.dataset, bundleOptions: bundleOptions(value) }
            : { dataset: value.dataset, writeStrategy: value.writeStrategy }),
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
  const busy = useStore(form.store, (state) => state.isSubmitting);
  const bundle = dataset === "catalog-bundle";
  const meta = TRANSFER_IMPORT_DATASET_META[dataset];

  return (
    <div className="grid min-w-0 gap-4">
      <ProblemNotice error={submitError} />
      <form
        aria-label="上传异步导入文件"
        className="grid min-w-0 gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <ConfigProvider componentDisabled={busy}>
          <div
            className={`grid min-w-0 items-end gap-3 ${bundle ? "sm:grid-cols-[1fr_auto]" : "sm:grid-cols-2"}`}
          >
            <form.AppField
              name="dataset"
              listeners={{
                onChange: ({ value }) => {
                  // 避免将上次的正式导入模式、公开策略或字段错误带到下一个数据集。
                  form.reset({ ...importDefaults, dataset: value }, { keepDefaultValues: true });
                  setSubmitError(undefined);
                },
              }}
            >
              {(field) => <field.SelectControl label="导入数据集" options={datasetOptions} />}
            </form.AppField>
            {!bundle && (
              <form.AppField name="writeStrategy">
                {(field) => (
                  <field.SelectControl
                    label="批量写入策略"
                    options={[...TRANSFER_WRITE_STRATEGY_OPTIONS]}
                  />
                )}
              </form.AppField>
            )}
            {meta.templateFilename && (
              <Button
                className="touch-target"
                icon={<DownloadOutlined aria-hidden="true" />}
                onClick={() => downloadTransferTemplate(dataset)}
              >
                下载标准模板
              </Button>
            )}
          </div>
          <Alert
            className="px-4 py-3"
            type="info"
            showIcon
            title={meta.description}
            description={meta.notes.map((note) => <div key={note}>{note}</div>)}
          />
          {bundle && <TransferBundleFields form={form} busy={busy} />}
          <form.Field
            name="file"
            validators={{
              onChange: ({ value }) => (value ? validateImportFile(value, dataset) : undefined),
            }}
          >
            {(field) => (
              <TransferImportFile
                key={dataset}
                dataset={dataset}
                file={field.state.value}
                issue={errorText(field.state.meta.errors)}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {bundle && (
              <div className="mr-auto flex flex-wrap items-center gap-2">
                <form.AppField name="dryRun">
                  {(field) => <field.ToggleControl label="仅预检（Dry-Run）" />}
                </form.AppField>
                <Typography.Text type="secondary">
                  {dryRun ? "不写入档案、字典或媒体" : "将正式写入待核验草稿"}
                </Typography.Text>
              </div>
            )}
            <form.Subscribe selector={(state) => Boolean(state.values.file) && state.canSubmit}>
              {(canUpload) => (
                <Button
                  className="touch-target"
                  type="primary"
                  htmlType="submit"
                  icon={<UploadOutlined aria-hidden="true" />}
                  loading={busy}
                  disabled={!canUpload || busy}
                >
                  {bundle ? (dryRun ? "发起导入预检" : "发起正式导入") : "发起异步导入"}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </ConfigProvider>
      </form>
      {trackedId && (
        <div key={trackedId} ref={revealProgress} className="min-w-0 scroll-mb-4">
          <TransferImportProgressCard jobId={trackedId} pollIntervalMs={pollIntervalMs} />
        </div>
      )}
    </div>
  );
}
