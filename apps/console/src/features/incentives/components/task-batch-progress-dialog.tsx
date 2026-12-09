import { LoadingOutlined, UploadOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Descriptions,
  Form,
  Input,
  Modal,
  Space,
  Table,
  type TableColumnsType,
  Tag,
  Typography,
} from "antd";
import { type ChangeEvent, type ReactElement, useId, useRef, useState } from "react";
import type { BatchOperationResult } from "../../../lib/batch";
import { ProblemNotice } from "../../../lib/problem-notice";
import { batchSyncTaskProgress } from "../api/batch";
import {
  MAX_TASK_PROGRESS_BATCH,
  type ParsedTaskProgressRow,
  parseTaskProgressLines,
} from "../schemas/batch";

/** 批量同步多会员任务进度弹窗入参。 */
export interface TaskBatchProgressDialogProps {
  taskId: string;
  title: string;
  targetValue?: number;
  onClose: () => void;
  onCompleted: (result: BatchOperationResult, labels: ReadonlyMap<string, string>) => Promise<void>;
}

const PLACEHOLDER =
  "e1630fd2-1609-4bfc-9393-b24f6716d13b,6\n96fefa12-bbec-4267-8995-d54987388b79 4";

const PREVIEW_COLUMNS: TableColumnsType<ParsedTaskProgressRow> = [
  {
    key: "lineNumber",
    title: "行号",
    width: 64,
    render: (_value, row) => <span className="tabular-nums">{row.lineNumber}</span>,
  },
  {
    key: "userId",
    title: "会员 UUID",
    width: 280,
    render: (_value, row) => (
      <span className="break-all font-mono text-xs">{row.userId || row.rawLine}</span>
    ),
  },
  {
    key: "observedValue",
    title: "累计观测值",
    width: 100,
    render: (_value, row) => <span className="tabular-nums">{row.observedValue ?? "—"}</span>,
  },
  {
    key: "status",
    title: "校验结果",
    render: (_value, row) => {
      if (row.status === "valid") {
        return (
          <Tag variant="filled" color="success" className="m-0!">
            有效
          </Tag>
        );
      }
      return (
        <Space size={6} wrap>
          <Tag
            variant="filled"
            color={row.status === "duplicate" ? "warning" : "error"}
            className="m-0!"
          >
            {row.status === "duplicate" ? "重复" : "错误"}
          </Tag>
          {row.error && (
            <Typography.Text type="danger" className="text-xs">
              {row.error}
            </Typography.Text>
          )}
        </Space>
      );
    },
  },
];

/**
 * 单个任务规则的批量同步多会员进度弹窗。
 * 支持文本粘贴（逗号、空格或 Tab 分隔）及本地 `.csv` 文件导入，先展示逐行校验与重复检测预览，确认后提交。
 */
export function TaskBatchProgressDialog({
  taskId,
  title,
  targetValue,
  onClose,
  onCompleted,
}: TaskBatchProgressDialogProps): ReactElement {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  const parsed = parseTaskProgressLines(raw);
  const canSubmit =
    !busy &&
    parsed.validCount > 0 &&
    parsed.invalidCount === 0 &&
    parsed.duplicateCount === 0 &&
    !parsed.limitError;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setFileError("");
    try {
      const content = await file.text();
      setRaw(content);
      setFileName(file.name);
    } catch {
      setFileError("读取 CSV 文件失败，请检查文件编码后重试。");
    }
  }

  async function handleSubmit(): Promise<void> {
    if (!canSubmit) return;
    setBusy(true);
    setError(undefined);
    try {
      const labels = new Map<string, string>();
      for (const item of parsed.validItems) {
        labels.set(item.userId, `${item.userId}（观测值 ${item.observedValue}）`);
      }
      const result = await batchSyncTaskProgress(taskId, parsed.validItems);
      onClose();
      await onCompleted(result, labels);
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      width={720}
      title="批量同步多会员任务进度"
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      footer={null}
      onCancel={() => {
        if (!busy) onClose();
      }}
    >
      <div className="grid gap-3">
        <Descriptions
          size="small"
          column={targetValue !== undefined ? 2 : 1}
          className="tabular-nums"
          items={[
            { key: "title", label: "目标任务", children: title },
            ...(targetValue !== undefined
              ? [{ key: "targetValue", label: "目标值", children: targetValue }]
              : []),
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography.Text type="secondary" className="text-xs">
            每行填写 <code>会员UUID,累计观测值</code>（支持逗号、空格或 Tab 分隔，最多{" "}
            {MAX_TASK_PROGRESS_BATCH} 行），或直接导入本地 <code>.csv</code> 文件。
          </Typography.Text>
          <Space size="small">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              aria-label="导入进度 CSV 文件"
              className="hidden"
              onChange={(event) => void handleFileChange(event)}
            />
            <Button
              size="small"
              autoInsertSpace={false}
              disabled={busy}
              icon={<UploadOutlined aria-hidden="true" />}
              onClick={() => fileInputRef.current?.click()}
            >
              导入 CSV 文件
            </Button>
          </Space>
        </div>
        {fileName && (
          <Typography.Text type="secondary" className="text-xs">
            已载入文件：{fileName}
          </Typography.Text>
        )}
        {fileError && <Alert type="error" showIcon title={fileError} />}
        <Form.Item
          layout="vertical"
          label={`批量粘贴或编辑（共 ${parsed.rows.length} / ${MAX_TASK_PROGRESS_BATCH} 行）`}
          htmlFor={inputId}
          className="mb-0!"
        >
          <Input.TextArea
            id={inputId}
            rows={6}
            disabled={busy}
            placeholder={PLACEHOLDER}
            value={raw}
            onChange={(event) => setRaw(event.target.value)}
          />
        </Form.Item>
        {parsed.rows.length > 0 && (
          <Space size="small" wrap>
            <Tag variant="filled" color="success" className="m-0!">
              有效 {parsed.validCount} 条
            </Tag>
            {parsed.duplicateCount > 0 && (
              <Tag variant="filled" color="warning" className="m-0!">
                重复 userId {parsed.duplicateCount} 条
              </Tag>
            )}
            {parsed.invalidCount > 0 && (
              <Tag variant="filled" color="error" className="m-0!">
                格式错误 {parsed.invalidCount} 条
              </Tag>
            )}
          </Space>
        )}
        {parsed.limitError && <Alert type="error" showIcon title={parsed.limitError} />}
        {parsed.rows.length > 0 && (
          <Table<ParsedTaskProgressRow>
            size="small"
            rowKey="lineNumber"
            columns={PREVIEW_COLUMNS}
            dataSource={parsed.rows}
            pagination={false}
            scroll={{ y: 200 }}
          />
        )}
        <ProblemNotice error={error} />
        <div className="flex justify-end gap-2 border-t border-[var(--ant-color-border-secondary)] pt-3">
          <Button autoInsertSpace={false} disabled={busy} onClick={onClose}>
            取消
          </Button>
          <Button
            type="primary"
            autoInsertSpace={false}
            {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
          >
            确认批量同步（{parsed.validCount}）
          </Button>
        </div>
      </div>
    </Modal>
  );
}
