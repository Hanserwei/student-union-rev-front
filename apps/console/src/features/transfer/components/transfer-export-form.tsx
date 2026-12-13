import { CloudDownloadOutlined } from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Form, Segmented } from "antd";
import type { ReactElement } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { consoleSessionSignal } from "../../../lib/session-requests";
import { utcIso } from "../../../lib/utc-input";
import { submitTransferExport, transferKeys } from "../api/transfer";
import {
  type AsyncExportFormValues,
  asyncExportFormSchema,
  TRANSFER_DATASET_LABELS,
  TRANSFER_EXPORT_DATASETS,
  TRANSFER_READ_STRATEGY_OPTIONS,
  type TransferExportDataset,
  type TransferExportFormat,
  type TransferJob,
} from "../schemas/transfer";

export interface TransferExportFormProps {
  defaultDataset?: TransferExportDataset | null | undefined;
  onSubmitted: (job: TransferJob) => void;
}

const datasetOptions = TRANSFER_EXPORT_DATASETS.map((value) => ({
  value,
  label: `${TRANSFER_DATASET_LABELS[value]} (${value})`,
}));

export function TransferExportForm({
  defaultDataset,
  onSubmitted,
}: TransferExportFormProps): ReactElement {
  const { message } = App.useApp();
  const client = useQueryClient();
  const defaults: AsyncExportFormValues = {
    dataset: defaultDataset ?? "audit-logs",
    format: "XLSX",
    readStrategy: "KEYSET",
    from: "",
    to: "",
  };
  const save = useEditorSave<AsyncExportFormValues>(async (value) => {
    const signal = consoleSessionSignal(client);
    const job = await submitTransferExport(
      {
        dataset: value.dataset,
        format: value.format,
        readStrategy: value.readStrategy,
        from: value.from ? utcIso(value.from) : null,
        to: value.to ? utcIso(value.to) : null,
      },
      signal,
    );
    await client.invalidateQueries({ queryKey: transferKeys.lists });
    if (!signal.aborted) {
      message.success("已创建异步大数据导出任务");
      onSubmitted(job);
    }
  });
  const form = useEditorForm({
    defaultValues: defaults,
    validators: { onSubmit: asyncExportFormSchema },
    onSubmit: save.submit,
  });

  return (
    <form
      aria-label="创建异步大数据导出"
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Alert
        type="info"
        showIcon
        title="异步导出适用于大批量数据"
        description="时间范围按操作审计的发生时间或会员的注册时间筛选。留空可导出整个数据集。"
      />
      <ProblemNotice error={save.error} />
      <form.AppField name="dataset">
        {(field) => <field.SelectControl label="导出数据集" options={datasetOptions} />}
      </form.AppField>
      <form.Field name="format">
        {(field) => {
          const issue = errorText(field.state.meta.errors);
          return (
            <Form.Item
              layout="vertical"
              label="文件格式"
              validateStatus={issue ? "error" : ""}
              help={issue}
              className="mb-0!"
            >
              <Segmented<TransferExportFormat>
                aria-label="文件格式"
                value={field.state.value}
                options={[
                  { value: "XLSX", label: "Excel (.xlsx)" },
                  { value: "CSV", label: "UTF-8 CSV (.csv)" },
                ]}
                onChange={(value) => field.handleChange(value)}
              />
            </Form.Item>
          );
        }}
      </form.Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <form.AppField name="from">
          {(field) => <field.DateControl label="起始时间（UTC，可选）" timeZone="UTC" />}
        </form.AppField>
        <form.AppField name="to">
          {(field) => <field.DateControl label="截止时间（UTC，可选）" timeZone="UTC" />}
        </form.AppField>
      </div>
      <form.AppField name="readStrategy">
        {(field) => (
          <field.SelectControl label="读取策略" options={[...TRANSFER_READ_STRATEGY_OPTIONS]} />
        )}
      </form.AppField>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(busy) => (
          <div className="flex justify-end">
            <Button
              type="primary"
              htmlType="submit"
              autoInsertSpace={false}
              loading={busy}
              icon={<CloudDownloadOutlined aria-hidden="true" />}
            >
              提交异步导出任务
            </Button>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
