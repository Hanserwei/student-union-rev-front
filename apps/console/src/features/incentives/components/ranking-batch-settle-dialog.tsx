import { LoadingOutlined } from "@ant-design/icons";
import { formatUtc } from "@student-union/domain";
import { Alert, Button, Form, Modal, Tag, Typography } from "antd";
import { type ReactElement, useId, useState } from "react";
import type { BatchOperationResult } from "../../../lib/batch";
import { ConsoleDatePicker } from "../../../lib/date-picker";
import { ProblemNotice } from "../../../lib/problem-notice";
import { batchSettleRankings } from "../api/batch";
import { expandRankingSettlementDates, MAX_RANKING_SETTLE_DAYS } from "../schemas/batch";
import { previousUtcDay } from "../schemas/search";

/** 批量补结历史日榜弹窗入参。 */
export interface RankingBatchSettleDialogProps {
  /** 当前页面查看的统计日，若早于 UTC 今日则用作默认起止日。 */
  defaultStatDate: string;
  onClose: () => void;
  onCompleted: (result: BatchOperationResult, labels: ReadonlyMap<string, string>) => Promise<void>;
}

/**
 * 批量补结多日历史发言日榜弹窗。
 * 选择早于 UTC 今日的起止日期范围（最多 31 天），自动展开为升序 `statDates` 预览并提交补结。
 */
export function RankingBatchSettleDialog({
  defaultStatDate,
  onClose,
  onCompleted,
}: RankingBatchSettleDialogProps): ReactElement {
  const startId = useId();
  const endId = useId();
  const initialDay =
    defaultStatDate < formatUtc(Date.now(), "yyyy-MM-dd") ? defaultStatDate : previousUtcDay();

  const [startDate, setStartDate] = useState(initialDay);
  const [endDate, setEndDate] = useState(initialDay);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  const expanded = expandRankingSettlementDates(startDate, endDate);
  const canSubmit = !busy && expanded.dates.length > 0 && !expanded.error;

  async function handleSubmit(): Promise<void> {
    if (!canSubmit) return;
    setBusy(true);
    setError(undefined);
    try {
      const labels = new Map<string, string>();
      for (const date of expanded.dates) {
        labels.set(date, `${date} UTC`);
      }
      const result = await batchSettleRankings(expanded.dates);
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
      width={600}
      title="批量补结历史日榜"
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
          选择需补结的 UTC 起止日期范围（含起止当日，最多 {MAX_RANKING_SETTLE_DAYS} 天且须早于 UTC
          今日）。服务端将按日期升序逐日补结并发放对应奖励，已结算日期保持幂等。
        </Typography.Paragraph>
        <div className="grid gap-3 sm:grid-cols-2">
          <Form.Item layout="vertical" label="起始日期（UTC）" htmlFor={startId} className="mb-0!">
            <ConsoleDatePicker
              id={startId}
              dateOnly
              timeZone="UTC"
              disabled={busy}
              value={startDate}
              onValueChange={setStartDate}
            />
          </Form.Item>
          <Form.Item layout="vertical" label="截止日期（UTC）" htmlFor={endId} className="mb-0!">
            <ConsoleDatePicker
              id={endId}
              dateOnly
              timeZone="UTC"
              disabled={busy}
              value={endDate}
              onValueChange={setEndDate}
            />
          </Form.Item>
        </div>
        {expanded.error && <Alert type="error" showIcon title={expanded.error} />}
        {expanded.dates.length > 0 && (
          <div className="grid gap-2 rounded-md border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] p-3">
            <Typography.Text strong className="text-xs tabular-nums">
              待补结 UTC 日期预览（共 {expanded.dates.length} 天）
            </Typography.Text>
            <section
              aria-label="待补结日期预览"
              className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto"
            >
              {expanded.dates.map((date) => (
                <Tag key={date} variant="filled" className="m-0! font-mono text-xs">
                  {date}
                </Tag>
              ))}
            </section>
          </div>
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
            确认批量补结（{expanded.dates.length} 天）
          </Button>
        </div>
      </div>
    </Modal>
  );
}
