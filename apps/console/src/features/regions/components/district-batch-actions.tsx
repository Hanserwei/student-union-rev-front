import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  BatchConfirmDialog,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { batchDeleteDistricts, batchDistrictStatus } from "../api/batch";
import type { District } from "../api/regions";
import { DistrictBatchCreateModal } from "./district-batch-create-modal";

interface PendingStatus {
  enabled: boolean;
  rows: readonly District[];
  labels: ReadonlyMap<string, string>;
}

interface PendingDelete {
  rows: readonly District[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 行政区子面板批量操作与批量新增弹窗入参。 */
export interface DistrictBatchActionsProps {
  cityCode: string;
  cityName: string;
  selection: TableSelectionController<District>;
  batchCreateOpen: boolean;
  onCloseBatchCreate: () => void;
  onRefresh: () => Promise<void>;
}

function districtLabel(district: District): string {
  if (district.name && district.code) return `${district.name}（${district.code}）`;
  return district.name || district.code || district.id || "未知行政区";
}

function buildLabelMap(rows: readonly District[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.id) map.set(row.id, districtLabel(row));
  }
  return map;
}

/**
 * 行政区子面板的批量启停、批量删除操作栏及批量新增弹窗控制器。
 */
export function DistrictBatchActions({
  cityCode,
  cityName,
  selection,
  batchCreateOpen,
  onCloseBatchCreate,
  onRefresh,
}: DistrictBatchActionsProps): ReactElement {
  const [confirming, setConfirming] = useState<PendingStatus | null>(null);
  const [deleting, setDeleting] = useState<PendingDelete | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  function openStatus(enabled: boolean): void {
    setConfirming({
      enabled,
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
  ): Promise<void> {
    selection.pruneSucceeded(result);
    setFeedback({ actionLabel, result, labels });
    await onRefresh();
  }

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={Boolean(confirming || deleting)}
        onClear={selection.clear}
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
          title={confirming.enabled ? "批量启用行政区" : "批量停用行政区"}
          description={
            confirming.enabled
              ? `确定启用「${cityName}」下已选的 ${confirming.rows.length} 个行政区吗？`
              : `确定停用「${cityName}」下已选的 ${confirming.rows.length} 个行政区吗？`
          }
          danger={!confirming.enabled}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void onRefresh()}
          onConfirm={async () => {
            const actionLabel = confirming.enabled ? "批量启用行政区" : "批量停用行政区";
            const result = await batchDistrictStatus(cityCode, confirming.rows, confirming.enabled);
            await finalize(actionLabel, result, confirming.labels);
          }}
        />
      )}
      {deleting && (
        <ReasonDialog
          title="批量删除行政区"
          description={`即将永久删除「${cityName}」下已选的 ${deleting.rows.length} 个行政区，删除后不可恢复。启用中或仍被档案引用的行政区将被后端拒绝并在结果明细中列出。`}
          onDismiss={() => setDeleting(null)}
          onRefresh={() => void onRefresh()}
          onConfirm={async (reason) => {
            const result = await batchDeleteDistricts(cityCode, deleting.rows, reason);
            await finalize("批量删除行政区", result, deleting.labels);
          }}
        />
      )}
      {batchCreateOpen && (
        <DistrictBatchCreateModal
          cityCode={cityCode}
          cityName={cityName}
          onClose={onCloseBatchCreate}
          onCompleted={async (result, labels) => {
            setFeedback({ actionLabel: "批量新增行政区", result, labels });
            await onRefresh();
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void onRefresh()}
      />
    </>
  );
}
