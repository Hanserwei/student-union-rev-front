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
import {
  batchArchiveActivities,
  batchDeleteActivities,
  batchPublishActivities,
  refreshAfterIncentiveBatch,
} from "../api/batch";
import { type Activity, configKey } from "../api/config";
import { MAX_ACTIVITY_BATCH } from "../schemas/batch";

interface PendingConfirm {
  action: "publish" | "archive";
  rows: readonly Activity[];
  labels: ReadonlyMap<string, string>;
}

interface PendingDelete {
  rows: readonly Activity[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 限时活动列表批量操作栏组件入参。 */
export interface ActivityBatchActionsProps {
  selection: TableSelectionController<Activity>;
}

function activityLabel(row: Activity): string {
  return row.title || row.id || "未知活动";
}

function buildLabelMap(rows: readonly Activity[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.id) map.set(row.id, activityLabel(row));
  }
  return map;
}

/**
 * 限时活动列表的批量发布、批量归档与批量删除操作栏及确认/结果弹窗。
 */
export function ActivityBatchActions({ selection }: ActivityBatchActionsProps): ReactElement {
  const client = useQueryClient();
  const [confirming, setConfirming] = useState<PendingConfirm | null>(null);
  const [deleting, setDeleting] = useState<PendingDelete | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  function openConfirm(action: PendingConfirm["action"]): void {
    const rows = [...selection.selectedRows];
    setConfirming({ action, rows, labels: buildLabelMap(rows) });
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
    await refreshAfterIncentiveBatch(client, result, deleted ? "activity" : undefined);
  }

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={Boolean(confirming || deleting)}
        onClear={selection.clear}
        hint={`单次最多 ${MAX_ACTIVITY_BATCH} 项`}
        actions={[
          {
            key: "publish",
            label: "批量发布",
            primary: true,
            onClick: () => openConfirm("publish"),
          },
          {
            key: "archive",
            label: "批量归档",
            danger: true,
            onClick: () => openConfirm("archive"),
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
          title={confirming.action === "publish" ? "批量发布活动" : "批量归档活动"}
          description={
            confirming.action === "publish"
              ? `确定发布已选的 ${confirming.rows.length} 个限时活动吗？发布后会员可在活动窗口内查看。`
              : `确定归档已选的 ${confirming.rows.length} 个限时活动吗？归档后会员端将停止展示。`
          }
          danger={confirming.action === "archive"}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: configKey })}
          onConfirm={async () => {
            const actionLabel = confirming.action === "publish" ? "批量发布活动" : "批量归档活动";
            const result =
              confirming.action === "publish"
                ? await batchPublishActivities(confirming.rows)
                : await batchArchiveActivities(confirming.rows);
            await finalize(actionLabel, result, confirming.labels, false);
          }}
        />
      )}
      {deleting && (
        <ReasonDialog
          title="批量删除活动"
          description={`即将永久删除已选的 ${deleting.rows.length} 个限时活动，删除后不可恢复。仍处于已发布状态的活动将被服务端拒绝并在结果明细中列出。`}
          onDismiss={() => setDeleting(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: configKey })}
          onConfirm={async (reason) => {
            const result = await batchDeleteActivities(deleting.rows, reason);
            await finalize("批量删除活动", result, deleting.labels, true);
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
