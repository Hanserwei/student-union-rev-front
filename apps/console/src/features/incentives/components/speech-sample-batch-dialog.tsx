import { LoadingOutlined, UploadOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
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
import { ConsoleDatePicker } from "../../../lib/date-picker";
import { ProblemNotice } from "../../../lib/problem-notice";
import { utcValue } from "../../../lib/utc-input";
import { batchRecordSpeechSamples } from "../api/batch";
import {
  MAX_SPEECH_SAMPLE_BATCH,
  type ParsedSpeechSampleRow,
  parseSpeechSampleLines,
} from "../schemas/batch";

/** 批量补录 Telegram 发言采样弹窗入参。 */
export interface SpeechSampleBatchDialogProps {
  /** 默认预填的 UTC 统计日期（通常取当前页面所选日榜日期）。 */
  defaultStatDate: string;
  onClose: () => void;
  onCompleted: (result: BatchOperationResult, labels: ReadonlyMap<string, string>) => Promise<void>;
}

const PLACEHOLDER = "172391,23\n285104,41,2026-06-02,2026-06-02T23:30:00Z";

const PREVIEW_COLUMNS: TableColumnsType<ParsedSpeechSampleRow> = [
  {
    key: "lineNumber",
    title: "行号",
    width: 56,
    render: (_value, row) => <span className="tabular-nums">{row.lineNumber}</span>,
  },
  {
    key: "telegramUserId",
    title: "Telegram ID",
    width: 120,
    render: (_value, row) => (
      <span className="font-mono text-xs">{row.telegramUserId ?? row.telegramUserIdRaw}</span>
    ),
  },
  {
    key: "messageCount",
    title: "发言数",
    width: 76,
    render: (_value, row) => (
      <span className="tabular-nums">{row.messageCount ?? row.messageCountRaw}</span>
    ),
  },
  {
    key: "statDate",
    title: "UTC 日期",
    width: 108,
    render: (_value, row) => <span className="font-mono text-xs">{row.statDate || "—"}</span>,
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
 * 发言日榜页的批量补录 Telegram 发言采样弹窗（上限 200 条）。
 * 支持统一默认 UTC 日期与 UTC 采样时间、逐行覆写日期/时间以及 CSV 文件本地解析与去重校验。
 */
export function SpeechSampleBatchDialog({
  defaultStatDate,
  onClose,
  onCompleted,
}: SpeechSampleBatchDialogProps): ReactElement {
  const dateId = useId();
  const sampledAtId = useId();
  const textareaId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [statDate, setStatDate] = useState(defaultStatDate);
  const [sampledAt, setSampledAt] = useState(() => utcValue(new Date().toISOString()));
  const [raw, setRaw] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  const parsed = parseSpeechSampleLines(raw, { statDate, sampledAt });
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
        const key = `${item.telegramUserId}:${item.statDate}`;
        labels.set(key, `TG ${item.telegramUserId}（${item.statDate}，发言 ${item.messageCount}）`);
      }
      const result = await batchRecordSpeechSamples(parsed.validItems);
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
      width={760}
      title="批量补录 Telegram 发言采样"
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
        <div className="grid gap-3 sm:grid-cols-2">
          <Form.Item
            layout="vertical"
            label="默认统计日期（UTC）"
            htmlFor={dateId}
            className="mb-0!"
          >
            <ConsoleDatePicker
              id={dateId}
              dateOnly
              timeZone="UTC"
              disabled={busy}
              value={statDate}
              onValueChange={setStatDate}
            />
          </Form.Item>
          <Form.Item
            layout="vertical"
            label="默认采样时间（UTC）"
            htmlFor={sampledAtId}
            className="mb-0!"
          >
            <ConsoleDatePicker
              id={sampledAtId}
              timeZone="UTC"
              disabled={busy}
              value={sampledAt}
              onValueChange={setSampledAt}
            />
          </Form.Item>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography.Text type="secondary" className="text-xs">
            每行填写 <code>telegramUserId,messageCount</code>，也可追加{" "}
            <code>,statDate,sampledAt</code> 覆写默认值（最多 {MAX_SPEECH_SAMPLE_BATCH} 条）。
          </Typography.Text>
          <Space size="small">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              aria-label="导入发言采样 CSV 文件"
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
          label={`批量采样数据（共 ${parsed.rows.length} / ${MAX_SPEECH_SAMPLE_BATCH} 条）`}
          htmlFor={textareaId}
          className="mb-0!"
        >
          <Input.TextArea
            id={textareaId}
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
                重复 {parsed.duplicateCount} 条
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
          <Table<ParsedSpeechSampleRow>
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
            确认批量补录（{parsed.validCount}）
          </Button>
        </div>
      </div>
    </Modal>
  );
}
