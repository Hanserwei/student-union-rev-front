import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  BatchConfirmDialog,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { batchDeleteTasks, batchSetTasksStatus, refreshAfterIncentiveBatch } from "../api/batch";
import { configKey, type Task } from "../api/config";
import { MAX_TASK_BATCH } from "../schemas/batch";

interface PendingStatus {
  enabled: boolean;
  rows: readonly Task[];
  labels: ReadonlyMap<string, string>;
}

interface PendingDelete {
  rows: readonly Task[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 任务规则列表批量操作栏组件入参。 */
export interface TaskBatchActionsProps {
  selection: TableSelectionController<Task>;
}

function taskLabel(row: Task): string {
  if (row.title && row.code) return `${row.title}（${row.code}）`;
  return row.title || row.code || row.id || "未知任务";
}

function buildLabelMap(rows: readonly Task[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.id) map.set(row.id, taskLabel(row));
  }
  return map;
}

/**
 * 任务规则列表的批量启用、批量停用与批量删除操作栏及确认/结果弹窗。
 */
export function TaskBatchActions({ selection }: TaskBatchActionsProps): ReactElement {
  const client = useQueryClient();
  const [confirming, setConfirming] = useState<PendingStatus | null>(null);
  const [deleting, setDeleting] = useState<PendingDelete | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  function openStatus(enabled: boolean): void {
    const rows = [...selection.selectedRows];
    setConfirming({ enabled, rows, labels: buildLabelMap(rows) });
  }

  function openDelete(): void {
    const rows = [...selection.selectedRows];
    setDeleting({ rows, labels: buildLabelMap(rows) });
  }

  async function finalize(
    actionLabel: string,
    result: BatchOperationResult,
    labels: ReadonlyMap<string, string>,
    deleted: boolean,
  ): Promise<void> {
    selection.pruneSucceeded(result);
    setFeedback({ actionLabel, result, labels });
    await refreshAfterIncentiveBatch(client, result, deleted ? "task" : undefined);
  }

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={Boolean(confirming || deleting)}
        onClear={selection.clear}
        hint={`单次最多 ${MAX_TASK_BATCH} 项`}
        actions={[
          {
            key: "enable",
            label: "批量启用",
            primary: true,
            onClick: () => openStatus(true),
          },
          {
            key: "disable",
            label: "批量停用",
            danger: true,
            onClick: () => openStatus(false),
          },
          {
            key: "delete",
            label: "批量删除",
            danger: true,
            onClick: openDelete,
          },
        ]}
      />
      {confirming && (
        <BatchConfirmDialog
          title={confirming.enabled ? "批量启用任务" : "批量停用任务"}
          description={
            confirming.enabled
              ? `确定启用已选的 ${confirming.rows.length} 条任务规则吗？启用后会员可按规则领取奖励。`
              : `确定停用已选的 ${confirming.rows.length} 条任务规则吗？停用后会员将无法继续领取。`
          }
          danger={!confirming.enabled}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: configKey })}
          onConfirm={async () => {
            const actionLabel = confirming.enabled ? "批量启用任务" : "批量停用任务";
            const result = await batchSetTasksStatus(confirming.rows, confirming.enabled);
            await finalize(actionLabel, result, confirming.labels, false);
          }}
        />
      )}
      {deleting && (
        <ReasonDialog
          title="批量删除任务"
          description={`即将永久删除已选的 ${deleting.rows.length} 条任务规则，删除后不可恢复。仍处于启用状态或已有会员进度的任务将被服务端拒绝并在结果明细中列出。`}
          onDismiss={() => setDeleting(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: configKey })}
          onConfirm={async (reason) => {
            const result = await batchDeleteTasks(deleting.rows, reason);
            await finalize("批量删除任务", result, deleting.labels, true);
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void client.invalidateQueries({ queryKey: configKey })}
      />
    </>
  );
}
