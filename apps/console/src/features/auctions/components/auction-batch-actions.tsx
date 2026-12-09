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
  type AuctionBatchRow,
  batchActivateAuctions,
  batchCancelAuctions,
  batchDeleteAuctions,
  batchSettleAuctions,
  MAX_AUCTION_BATCH,
  refreshAfterAuctionBatch,
} from "../api/batch";
import { auctionKey } from "../api/queries";

interface PendingConfirm {
  kind: "activate" | "settle";
  rows: readonly AuctionBatchRow[];
  labels: ReadonlyMap<string, string>;
}

interface PendingReason {
  kind: "cancel" | "delete";
  rows: readonly AuctionBatchRow[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 竞拍场次列表批量操作栏组件入参。 */
export interface AuctionBatchActionsProps {
  selection: TableSelectionController<AuctionBatchRow>;
}

function auctionLabel(row: AuctionBatchRow): string {
  return row.title || row.auctionId || "未知场次";
}

function buildLabelMap(rows: readonly AuctionBatchRow[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.auctionId) map.set(row.auctionId, auctionLabel(row));
  }
  return map;
}

/**
 * 竞拍场次列表的批量上架激活、批量手动交割、批量取消与批量删除操作栏及弹窗集合（单次上限 50 场）。
 */
export function AuctionBatchActions({ selection }: AuctionBatchActionsProps): ReactElement {
  const client = useQueryClient();
  const [confirming, setConfirming] = useState<PendingConfirm | null>(null);
  const [reasonAction, setReasonAction] = useState<PendingReason | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  function openConfirm(kind: PendingConfirm["kind"]): void {
    const rows = [...selection.selectedRows];
    setConfirming({ kind, rows, labels: buildLabelMap(rows) });
  }

  function openReason(kind: PendingReason["kind"]): void {
    const rows = [...selection.selectedRows];
    setReasonAction({ kind, rows, labels: buildLabelMap(rows) });
  }

  async function finalize(
    actionLabel: string,
    result: BatchOperationResult,
    labels: ReadonlyMap<string, string>,
    deleted: boolean,
  ): Promise<void> {
    selection.pruneSucceeded(result);
    setFeedback({ actionLabel, result, labels });
    await refreshAfterAuctionBatch(client, result, deleted);
  }

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={Boolean(confirming || reasonAction)}
        onClear={selection.clear}
        hint={`单次最多 ${MAX_AUCTION_BATCH} 场`}
        actions={[
          {
            key: "activate",
            label: "批量上架激活",
            primary: true,
            onClick: () => openConfirm("activate"),
          },
          {
            key: "settle",
            label: "批量手动交割",
            onClick: () => openConfirm("settle"),
          },
          {
            key: "cancel",
            label: "批量取消场次",
            danger: true,
            onClick: () => openReason("cancel"),
          },
          {
            key: "delete",
            label: "批量删除场次",
            danger: true,
            onClick: () => openReason("delete"),
          },
        ]}
      />
      {confirming && (
        <BatchConfirmDialog
          title={confirming.kind === "activate" ? "批量上架激活" : "批量手动交割"}
          description={
            confirming.kind === "activate"
              ? `确定将已选的 ${confirming.rows.length} 个竞拍场次批量上架激活吗？非待开拍或版本号冲突的场次将在结果明细中列出。`
              : `确定对已选的 ${confirming.rows.length} 个竞拍场次执行手动交割吗？仅已到实际截止时间的开放场次会被交割，其余场次将在结果明细中返回失败原因。`
          }
          onCancel={() => setConfirming(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: auctionKey })}
          onConfirm={async () => {
            const actionLabel = confirming.kind === "activate" ? "批量上架激活" : "批量手动交割";
            const result =
              confirming.kind === "activate"
                ? await batchActivateAuctions(confirming.rows)
                : await batchSettleAuctions(confirming.rows);
            await finalize(actionLabel, result, confirming.labels, false);
          }}
        />
      )}
      {reasonAction && (
        <ReasonDialog
          title={reasonAction.kind === "cancel" ? "批量取消场次" : "批量删除场次"}
          description={
            reasonAction.kind === "cancel"
              ? `高危操作：即将取消已选的 ${reasonAction.rows.length} 个竞拍场次，取消将全额退回所有参与者的冻结积分且不可恢复。请填写操作理由。`
              : `即将永久删除已选的 ${reasonAction.rows.length} 个草稿或已取消场次，删除后不可恢复。已有出价、持仓、资格历史或仍处于开放/已交割状态的场次将被服务端拒绝并在结果明细中列出。`
          }
          onDismiss={() => setReasonAction(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: auctionKey })}
          onConfirm={async (reason) => {
            const actionLabel = reasonAction.kind === "cancel" ? "批量取消场次" : "批量删除场次";
            const deleted = reasonAction.kind === "delete";
            const result = deleted
              ? await batchDeleteAuctions(reasonAction.rows, reason)
              : await batchCancelAuctions(reasonAction.rows, reason);
            await finalize(actionLabel, result, reasonAction.labels, deleted);
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void client.invalidateQueries({ queryKey: auctionKey })}
      />
    </>
  );
}
