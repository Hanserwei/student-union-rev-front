import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { batchResubmitEvents, type EventRecord, eventKey } from "../api/events";
import { refreshOperations } from "../api/invalidate";

interface PendingResubmit {
  publicationIds: readonly string[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 事件投递精准批量重投操作栏入参。 */
export interface EventsBatchActionsProps {
  /** 当前页未完成投递表格的多选控制器。 */
  selection: TableSelectionController<EventRecord>;
}

function buildEventLabelMap(rows: readonly EventRecord[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (!row.id) continue;
    const prefix = [row.eventType, row.listenerId].filter(Boolean).join(" · ");
    map.set(row.id, prefix ? `${prefix}（${row.id}）` : row.id);
  }
  return map;
}

/**
 * 未完成投递表格的精准批量重投操作栏、理由确认框与结果明细弹窗。
 * 与顶部按发布时间条件触发的全站批量重投互补，提交后同步刷新列表与 5 项事件统计卡片。
 */
export function EventsBatchActions({ selection }: EventsBatchActionsProps): ReactElement {
  const cache = useQueryClient();
  const [pending, setPending] = useState<PendingResubmit | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  function openResubmitDialog(): void {
    const publicationIds = selection.selectedRows
      .map((row) => row.id)
      .filter((id): id is string => Boolean(id));
    if (publicationIds.length === 0) return;
    setPending({
      publicationIds,
      labels: buildEventLabelMap(selection.selectedRows),
    });
  }

  const count = selection.selectedCount;

  return (
    <>
      <BatchActionBar
        selectedCount={count}
        busy={Boolean(pending)}
        onClear={selection.clear}
        hint="仅可勾选待重投事件，单批最多 100 项"
        actions={[
          {
            key: "batch-resubmit",
            label: `批量重投所选事件（${count}）`,
            primary: true,
            onClick: openResubmitDialog,
          },
        ]}
      />
      {pending && (
        <ReasonDialog
          title="批量重投所选事件"
          description={`即将向对应监听器精准重投已选的 ${pending.publicationIds.length} 条未完成投递。状态变更或旧载荷不可读的条目将在结果明细中单独列出。`}
          conflictMessage="部分事件当前状态已变化，请刷新后核对。"
          onDismiss={() => setPending(null)}
          onRefresh={() => void refreshOperations(cache, eventKey)}
          onConfirm={async (reason) => {
            const result = await batchResubmitEvents(pending.publicationIds, reason);
            selection.pruneSucceeded(result);
            setFeedback({ result, labels: pending.labels });
            await refreshOperations(cache, eventKey);
          }}
        />
      )}
      <BatchResultModal
        actionLabel="批量重投所选事件"
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void refreshOperations(cache, eventKey)}
      />
    </>
  );
}
