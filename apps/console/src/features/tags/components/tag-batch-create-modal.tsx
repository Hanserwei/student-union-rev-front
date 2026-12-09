import { LoadingOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input, Modal, Table, type TableColumnsType, Typography } from "antd";
import { type ReactElement, useId, useState } from "react";
import type { BatchOperationResult } from "../../../lib/batch";
import { ProblemNotice } from "../../../lib/problem-notice";
import { batchCreateTags } from "../api/batch";
import {
  MAX_TAG_BATCH_CREATE,
  type ParsedTagBatchRow,
  parseTagBatchLines,
  toTagBatchCreateItems,
} from "../schemas/batch";

/** 批量新增标签弹窗入参。 */
export interface TagBatchCreateModalProps {
  groupId: string;
  groupName: string;
  onClose: () => void;
  onCompleted: (result: BatchOperationResult, labels: ReadonlyMap<string, string>) => Promise<void>;
}

const EXAMPLE_TEXT = "gentle,温柔体贴,沟通耐心温和\ntall,高挑身材";

const PREVIEW_COLUMNS: TableColumnsType<ParsedTagBatchRow> = [
  {
    key: "lineNumber",
    title: "行号",
    width: 64,
    render: (_value, row) => <span className="tabular-nums">{row.lineNumber}</span>,
  },
  {
    key: "code",
    title: "编码",
    width: 140,
    render: (_value, row) => <span className="font-mono text-xs">{row.code}</span>,
  },
  {
    key: "name",
    title: "名称",
    width: 150,
    render: (_value, row) => row.name,
  },
  {
    key: "description",
    title: "说明",
    render: (_value, row) => row.description || "—",
  },
];

/**
 * 分组内批量新增标签弹窗，支持多行 `编码,名称[,说明]` 录入与实时校验预览，单批上限 50 条。
 */
export function TagBatchCreateModal({
  groupId,
  groupName,
  onClose,
  onCompleted,
}: TagBatchCreateModalProps): ReactElement {
  const inputId = useId();
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  const parsed = parseTagBatchLines(raw);
  const canSubmit = !busy && parsed.rows.length > 0 && parsed.errors.length === 0;

  async function handleSubmit(): Promise<void> {
    if (!canSubmit) return;
    setBusy(true);
    setError(undefined);
    try {
      const items = toTagBatchCreateItems(parsed.rows);
      const labels = new Map<string, string>();
      for (const row of parsed.rows) {
        labels.set(row.code, `${row.name}（${row.code}）`);
      }
      const result = await batchCreateTags(groupId, items);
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
      width={680}
      title={`批量新增标签 · ${groupName}`}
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
        <Typography.Paragraph type="secondary" className="mb-0!">
          每行录入一条标签，格式为 <code>编码,名称</code> 或 <code>编码,名称,说明</code>
          （支持中英文逗号，单次最多 {MAX_TAG_BATCH_CREATE}{" "}
          条）。低龄敏感语义或编码冲突将由后端逐条拦截并在结果明细中列出。
        </Typography.Paragraph>
        <Form.Item
          layout="vertical"
          label={`批量录入（已解析 ${parsed.rows.length} / ${MAX_TAG_BATCH_CREATE} 条）`}
          htmlFor={inputId}
          className="mb-0!"
        >
          <Input.TextArea
            id={inputId}
            rows={6}
            disabled={busy}
            placeholder={EXAMPLE_TEXT}
            value={raw}
            onChange={(event) => setRaw(event.target.value)}
          />
        </Form.Item>
        {parsed.errors.length > 0 && (
          <Alert
            type="error"
            showIcon
            title="格式校验未通过"
            description={
              <ul className="m-0 list-disc ps-4 text-xs">
                {parsed.errors.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            }
          />
        )}
        {parsed.rows.length > 0 && (
          <Table<ParsedTagBatchRow>
            size="small"
            rowKey="lineNumber"
            columns={PREVIEW_COLUMNS}
            dataSource={parsed.rows}
            pagination={false}
            scroll={{ y: 180 }}
          />
        )}
        <ProblemNotice error={error} />
        <div className="flex justify-end gap-2 pt-1">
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
            确认批量新增（{parsed.rows.length}）
          </Button>
        </div>
      </div>
    </Modal>
  );
}
