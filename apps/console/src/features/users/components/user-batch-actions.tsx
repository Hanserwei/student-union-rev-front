import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ReasonDialog } from "../../../lib/reason-dialog";
import {
  batchActivateUsers,
  batchRevokeUserSessions,
  batchSuspendUsers,
  refreshAfterUserBatch,
  type UserBatchRow,
} from "../api/batch";
import { usersKey } from "../api/queries";
import { MAX_USER_BATCH } from "../schemas/batch";
import { BatchAdjustmentDialog } from "./batch-adjustment-dialog";
import { BatchReviewCitiesDialog } from "./batch-review-cities-dialog";

type ReasonActionKind = "suspend" | "activate" | "revoke-sessions";

interface PendingReasonAction {
  kind: ReasonActionKind;
  rows: readonly UserBatchRow[];
  labels: ReadonlyMap<string, string>;
  includesSelf: boolean;
}

interface PendingModalAction {
  kind: "review-cities" | "adjust";
  rows: readonly UserBatchRow[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 会员治理列表批量操作组件入参。 */
export interface UserBatchActionsProps {
  /** 表格多选控制器。 */
  selection: TableSelectionController<UserBatchRow>;
  /** 当前登录管理员 ID，用于在停用/吊销会话前提示包含自身账号。 */
  currentUserId?: string | undefined;
}

function userLabel(row: UserBatchRow): string {
  if (row.displayName && row.username && row.displayName !== row.username) {
    return `${row.displayName} (@${row.username})`;
  }
  return row.displayName || row.username || row.userId || "未知会员";
}

function buildLabelMap(rows: readonly UserBatchRow[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.userId) map.set(row.userId, userLabel(row));
  }
  return map;
}

function containsCurrentUser(
  rows: readonly UserBatchRow[],
  currentUserId: string | undefined,
): boolean {
  if (!currentUserId) return false;
  const normalized = currentUserId.toLowerCase();
  return rows.some((row) => row.userId?.toLowerCase() === normalized);
}

function reasonDialogCopy(pending: PendingReasonAction): { title: string; description: string } {
  const count = pending.rows.length;
  const selfNotice = pending.includesSelf
    ? "注意：当前勾选包含您正在登录的管理员账号，服务端将拒绝操作自身并在结果明细中标记冲突。"
    : "";

  switch (pending.kind) {
    case "suspend":
      return {
        title: "批量停用账号",
        description: `即将停用已选的 ${count} 个账号并吊销其全部有效会话。${selfNotice}`,
      };
    case "activate":
      return {
        title: "批量恢复账号",
        description: `即将恢复已选的 ${count} 个停用账号，使其重新允许登录与使用服务。`,
      };
    case "revoke-sessions":
      return {
        title: "批量吊销会话",
        description: `即将吊销已选的 ${count} 个账号的全部有效登录会话，目标账号须重新登录。${selfNotice}`,
      };
  }
}

/**
 * 会员治理列表的批量操作栏与弹窗集合：
 * 支持批量停用、批量恢复、批量吊销全部会话、批量分配审核分城与批量积分/信誉人工调账。
 */
export function UserBatchActions({
  selection,
  currentUserId,
}: UserBatchActionsProps): ReactElement {
  const client = useQueryClient();
  const [reasonAction, setReasonAction] = useState<PendingReasonAction | null>(null);
  const [modalAction, setModalAction] = useState<PendingModalAction | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  const selectedIncludesSelf = containsCurrentUser(selection.selectedRows, currentUserId);

  function openReasonAction(kind: ReasonActionKind): void {
    const rows = [...selection.selectedRows];
    setReasonAction({
      kind,
      rows,
      labels: buildLabelMap(rows),
      includesSelf: containsCurrentUser(rows, currentUserId),
    });
  }

  function openModalAction(kind: PendingModalAction["kind"]): void {
    const rows = [...selection.selectedRows];
    setModalAction({
      kind,
      rows,
      labels: buildLabelMap(rows),
    });
  }

  async function finalize(
    actionLabel: string,
    result: BatchOperationResult,
    labels: ReadonlyMap<string, string>,
    includeAccounts = false,
  ): Promise<void> {
    selection.pruneSucceeded(result);
    setFeedback({ actionLabel, result, labels });
    await refreshAfterUserBatch(client, includeAccounts);
  }

  const busy = Boolean(reasonAction || modalAction);
  const copy = reasonAction ? reasonDialogCopy(reasonAction) : null;

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={busy}
        onClear={selection.clear}
        hint={
          selectedIncludesSelf
            ? `单次最多 ${MAX_USER_BATCH} 人（已含当前登录管理员，停用/吊销自身将被后端拒绝）`
            : `单次最多 ${MAX_USER_BATCH} 人`
        }
        actions={[
          {
            key: "suspend",
            label: "批量停用",
            danger: true,
            onClick: () => openReasonAction("suspend"),
          },
          {
            key: "activate",
            label: "批量恢复",
            onClick: () => openReasonAction("activate"),
          },
          {
            key: "revoke-sessions",
            label: "批量吊销会话",
            danger: true,
            onClick: () => openReasonAction("revoke-sessions"),
          },
          {
            key: "review-cities",
            label: "批量分配分城",
            onClick: () => openModalAction("review-cities"),
          },
          {
            key: "adjust",
            label: "批量人工调账",
            primary: true,
            onClick: () => openModalAction("adjust"),
          },
        ]}
      />
      {reasonAction && copy && (
        <ReasonDialog
          title={copy.title}
          description={copy.description}
          onDismiss={() => setReasonAction(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: usersKey })}
          onConfirm={async (reason) => {
            const result =
              reasonAction.kind === "suspend"
                ? await batchSuspendUsers(reasonAction.rows, reason)
                : reasonAction.kind === "activate"
                  ? await batchActivateUsers(reasonAction.rows, reason)
                  : await batchRevokeUserSessions(reasonAction.rows, reason);
            await finalize(copy.title, result, reasonAction.labels);
          }}
        />
      )}
      {modalAction?.kind === "review-cities" && (
        <BatchReviewCitiesDialog
          rows={modalAction.rows}
          onClose={() => setModalAction(null)}
          onCompleted={async (result) => {
            await finalize("批量分配审核分城", result, modalAction.labels);
          }}
        />
      )}
      {modalAction?.kind === "adjust" && (
        <BatchAdjustmentDialog
          rows={modalAction.rows}
          onClose={() => setModalAction(null)}
          onCompleted={async (result) => {
            await finalize("批量人工调账", result, modalAction.labels, true);
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void client.invalidateQueries({ queryKey: usersKey })}
      />
    </>
  );
}
