import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { refreshOperations } from "../api/invalidate";
import { batchRetryJobs, type MediaJob, mediaKey } from "../api/media";

interface PendingRetry {
  jobIds: readonly string[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 私有凭证处理任务批量重试操作栏入参。 */
export interface JobsBatchActionsProps {
  /** 当前页处理任务表格的多选控制器。 */
  selection: TableSelectionController<MediaJob>;
}

function buildJobLabelMap(rows: readonly MediaJob[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (!row.jobId) continue;
    const prefix = [row.cityCode, row.jobType].filter(Boolean).join(" · ");
    map.set(row.jobId, prefix ? `${prefix}（${row.jobId}）` : row.jobId);
  }
  return map;
}

/**
 * 私有凭证处理任务批量重试操作栏、理由确认框与结果明细弹窗。
 * 批量提交后统一刷新任务列表与顶部 6 项凭证运维统计卡片。
 */
export function JobsBatchActions({ selection }: JobsBatchActionsProps): ReactElement {
  const cache = useQueryClient();
  const [pending, setPending] = useState<PendingRetry | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  function openRetryDialog(): void {
    const jobIds = selection.selectedRows
      .map((row) => row.jobId)
      .filter((id): id is string => Boolean(id));
    if (jobIds.length === 0) return;
    setPending({
      jobIds,
      labels: buildJobLabelMap(selection.selectedRows),
    });
  }

  const count = selection.selectedCount;

  return (
    <>
      <BatchActionBar
        selectedCount={count}
        busy={Boolean(pending)}
        onClear={selection.clear}
        hint="仅可勾选未销毁的失败任务，单批最多 100 项"
        actions={[
          {
            key: "batch-retry",
            label: `批量重试所选任务（${count}）`,
            primary: true,
            onClick: openRetryDialog,
          },
        ]}
      />
      {pending && (
        <ReasonDialog
          title="批量重试所选任务"
          description={`即将重新排队所选的 ${pending.jobIds.length} 个失败处理任务并归零尝试次数。保留期已过或状态已变更的任务将在结果明细中单独列出。`}
          conflictMessage="部分任务状态或资产保留期已变化，请刷新后核对。"
          onDismiss={() => setPending(null)}
          onRefresh={() => void refreshOperations(cache, mediaKey)}
          onConfirm={async (reason) => {
            const result = await batchRetryJobs(pending.jobIds, reason);
            selection.pruneSucceeded(result);
            setFeedback({ result, labels: pending.labels });
            await refreshOperations(cache, mediaKey);
          }}
        />
      )}
      <BatchResultModal
        actionLabel="批量重试所选任务"
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void refreshOperations(cache, mediaKey)}
      />
    </>
  );
}
