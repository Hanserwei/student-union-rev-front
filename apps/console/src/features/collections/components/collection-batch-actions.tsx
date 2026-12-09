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
  batchDeleteCollections,
  batchPublishCollections,
  batchUnpublishCollections,
  type CollectionBatchRow,
  refreshAfterCollectionBatch,
} from "../api/batch";
import { collectionKey } from "../api/collections";

interface PendingConfirm {
  publish: boolean;
  rows: readonly CollectionBatchRow[];
  labels: ReadonlyMap<string, string>;
}

interface PendingDelete {
  rows: readonly CollectionBatchRow[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 专区列表批量操作组件入参。 */
export interface CollectionBatchActionsProps {
  /** 当前列表筛选的城市代码；为空表示不限定城市范围。 */
  cityCode: string;
  selection: TableSelectionController<CollectionBatchRow>;
}

function collectionLabel(row: CollectionBatchRow): string {
  return row.title || row.slug || row.id || "未知专区";
}

function buildLabelMap(rows: readonly CollectionBatchRow[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.id) map.set(row.id, collectionLabel(row));
  }
  return map;
}

/**
 * 专区列表的批量发布、批量下架与批量删除操作栏及确认/结果弹窗。
 */
export function CollectionBatchActions({
  cityCode,
  selection,
}: CollectionBatchActionsProps): ReactElement {
  const client = useQueryClient();
  const [confirming, setConfirming] = useState<PendingConfirm | null>(null);
  const [deleting, setDeleting] = useState<PendingDelete | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  function openConfirm(publish: boolean): void {
    setConfirming({
      publish,
      rows: [...selection.selectedRows],
      labels: buildLabelMap(selection.selectedRows),
    });
  }

  function openDelete(): void {
    setDeleting({
      rows: [...selection.selectedRows],
      labels: buildLabelMap(selection.selectedRows),
    });
  }

  async function finalize(
    actionLabel: string,
    result: BatchOperationResult,
    labels: ReadonlyMap<string, string>,
    deleted: boolean,
  ): Promise<void> {
    selection.pruneSucceeded(result);
    setFeedback({ actionLabel, result, labels });
    await refreshAfterCollectionBatch(client, result, deleted);
  }

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={Boolean(confirming || deleting)}
        onClear={selection.clear}
        actions={[
          {
            key: "publish",
            label: "批量发布",
            primary: true,
            onClick: () => openConfirm(true),
          },
          {
            key: "unpublish",
            label: "批量下架",
            danger: true,
            onClick: () => openConfirm(false),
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
          title={confirming.publish ? "批量发布专区" : "批量下架专区"}
          description={
            confirming.publish
              ? `确定发布已选的 ${confirming.rows.length} 个专区吗？发布后将面向前台展示。`
              : `确定下架已选的 ${confirming.rows.length} 个专区吗？下架后将停止前台展示。`
          }
          danger={!confirming.publish}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: collectionKey })}
          onConfirm={async () => {
            const actionLabel = confirming.publish ? "批量发布专区" : "批量下架专区";
            const result = confirming.publish
              ? await batchPublishCollections(confirming.rows, cityCode)
              : await batchUnpublishCollections(confirming.rows, cityCode);
            await finalize(actionLabel, result, confirming.labels, false);
          }}
        />
      )}
      {deleting && (
        <ReasonDialog
          title="批量删除专区"
          description={`即将永久删除已选的 ${deleting.rows.length} 个专区，删除后不可恢复。已发布的专区将被后端拒绝并在结果明细中列出。`}
          onDismiss={() => setDeleting(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: collectionKey })}
          onConfirm={async (reason) => {
            const result = await batchDeleteCollections(deleting.rows, cityCode, reason);
            await finalize("批量删除专区", result, deleting.labels, true);
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void client.invalidateQueries({ queryKey: collectionKey })}
      />
    </>
  );
}
