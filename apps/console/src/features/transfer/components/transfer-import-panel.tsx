import { DownloadOutlined, UploadOutlined } from "@ant-design/icons";
import { useStore } from "@tanstack/react-form";
import { Alert, App, Button, ConfigProvider, Typography } from "antd";
import type { ReactElement } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { downloadTransferTemplate } from "../api/transfer";
import { useBatchImportQueue } from "../hooks/use-batch-import-queue";
import { importDefaults, importFieldErrors } from "../schemas/import-form";
import {
  TRANSFER_DATASET_LABELS,
  TRANSFER_IMPORT_DATASET_META,
  TRANSFER_IMPORT_DATASETS,
  TRANSFER_WRITE_STRATEGY_OPTIONS,
  type TransferImportDataset,
  type TransferJob,
  validateImportFile,
} from "../schemas/transfer";
import { TransferBatchProgressCard } from "./transfer-batch-progress-card";
import { TransferBundleFields } from "./transfer-bundle-fields";
import { TransferImportFile } from "./transfer-import-file";
import { TransferImportProgressCard } from "./transfer-import-progress-card";
import { TransferUploadProgress } from "./transfer-upload-progress";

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
  const queue = useBatchImportQueue(onJobCreated);
  const form = useEditorForm({
    defaultValues: { ...importDefaults, dataset: defaultDataset ?? importDefaults.dataset },
    onSubmitMeta: { retryFailed: false },
    onSubmit: async ({ value, formApi, meta }) => {
      const result = await queue.submit(value, meta.retryFailed);
      if (result?.errors.length) {
        formApi.setErrorMap({ onSubmit: { fields: importFieldErrors(result.errors) } });
      }
      if (!result?.complete) return;
      const preview = value.dataset === "catalog-bundle" && value.dryRun;
      if (!preview) {
        formApi.resetField("files");
        formApi.resetField("dryRun");
      }
      message.success(preview ? "预检任务已提交" : "导入文件已上传，后台开始处理");
    },
  });

  const dataset = useStore(form.store, (state) => state.values.dataset);
  const dryRun = useStore(form.store, (state) => state.values.dryRun);
  const busy = useStore(form.store, (state) => state.isSubmitting);
  const bundle = dataset === "catalog-bundle";
  const meta = TRANSFER_IMPORT_DATASET_META[dataset];
  const files = useStore(form.store, (state) => state.values.files);
  const canSubmit = useStore(form.store, (state) => state.canSubmit);
  const preview = bundle && dryRun;
  const states = preview ? queue.uploads.preview : queue.uploads.commit;
  const failed = Array.from(states.values()).some((state) => state.status === "failed");
  const canUpload = files.length > states.size || (preview && !failed && files.length > 0);
  const tracking = queue.tracking;
  const firstJob = tracking?.jobs[0];

  return (
    <div className="grid min-w-0 gap-4">
      <form
        aria-label="上传异步导入文件"
        className="grid min-w-0 gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && canUpload) void form.handleSubmit();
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
                  queue.retain([]);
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
            name="files"
            validators={{
              onChange: ({ value }) =>
                value.some((file) => validateImportFile(file, dataset))
                  ? "请移除格式或大小不符合要求的文件。"
                  : undefined,
            }}
          >
            {(field) => (
              <TransferImportFile
                key={dataset}
                dataset={dataset}
                files={field.state.value}
                states={states}
                issue={errorText(field.state.meta.errors)}
                onChange={(files) => {
                  queue.retain(files);
                  field.handleChange(files);
                }}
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
            {failed && (
              <Button
                className="touch-target"
                disabled={!canSubmit || busy}
                onClick={() => void form.handleSubmit({ retryFailed: true })}
              >
                重试失败项
              </Button>
            )}
            <Button
              className="touch-target"
              type="primary"
              htmlType="submit"
              icon={<UploadOutlined aria-hidden="true" />}
              loading={busy}
              disabled={!canUpload || !canSubmit || busy}
            >
              {bundle ? (dryRun ? "发起导入预检" : "发起正式导入") : "发起异步导入"}
            </Button>
          </div>
        </ConfigProvider>
        <TransferUploadProgress
          total={files.length}
          states={states}
          busy={busy}
          stopping={queue.stopping}
          onStop={queue.stop}
        />
      </form>
      {tracking && firstJob && (
        <div key={firstJob.id} ref={revealProgress} className="min-w-0 scroll-mb-4">
          {tracking.multiple ? (
            <TransferBatchProgressCard tracking={tracking} pollIntervalMs={pollIntervalMs} />
          ) : (
            <TransferImportProgressCard jobId={firstJob.id} pollIntervalMs={pollIntervalMs} />
          )}
        </div>
      )}
    </div>
  );
}
