import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  BatchConfirmDialog,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { batchCityStatus, batchDeleteCities } from "../api/batch";
import type { City } from "../api/regions";

interface PendingStatus {
  enabled: boolean;
  rows: readonly City[];
  labels: ReadonlyMap<string, string>;
}

interface PendingDelete {
  rows: readonly City[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 城市列表批量操作组件入参。 */
export interface CityBatchActionsProps {
  selection: TableSelectionController<City>;
  /** 当前展开行政区面板的城市代码；若被批量删除成功需收起面板。 */
  activeDistrictCity: string | undefined;
  onCloseDistrictPanel: () => void;
  onRefresh: () => Promise<void>;
}

function cityLabel(city: City): string {
  if (city.name && city.code) return `${city.name}（${city.code}）`;
  return city.name || city.code || "未知城市";
}

function buildLabelMap(rows: readonly City[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.code) map.set(row.code, cityLabel(row));
  }
  return map;
}

/**
 * 地区站点城市列表的批量启用、批量停用与批量删除操作栏及确认/结果弹窗。
 */
export function CityBatchActions({
  selection,
  activeDistrictCity,
  onCloseDistrictPanel,
  onRefresh,
}: CityBatchActionsProps): ReactElement {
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
    deleted: boolean,
  ): Promise<void> {
    selection.pruneSucceeded(result);
    if (
      deleted &&
      activeDistrictCity &&
      result.items.some((item) => item.status === "SUCCEEDED" && item.id === activeDistrictCity)
    ) {
      onCloseDistrictPanel();
    }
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
          title={confirming.enabled ? "批量启用城市" : "批量停用城市"}
          description={
            confirming.enabled
              ? `确定启用已选的 ${confirming.rows.length} 个城市站点吗？启用后将对公众开放。`
              : `确定停用已选的 ${confirming.rows.length} 个城市站点吗？停用后将退出公开城市列表。`
          }
          danger={!confirming.enabled}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void onRefresh()}
          onConfirm={async () => {
            const actionLabel = confirming.enabled ? "批量启用城市" : "批量停用城市";
            const result = await batchCityStatus(confirming.rows, confirming.enabled);
            await finalize(actionLabel, result, confirming.labels, false);
          }}
        />
      )}
      {deleting && (
        <ReasonDialog
          title="批量删除城市"
          description={`即将永久删除已选的 ${deleting.rows.length} 个城市站点，删除后不可恢复。启用中或仍关联行政区/业务数据的站点将被后端拒绝并在结果明细中列出。`}
          onDismiss={() => setDeleting(null)}
          onRefresh={() => void onRefresh()}
          onConfirm={async (reason) => {
            const result = await batchDeleteCities(deleting.rows, reason);
            await finalize("批量删除城市", result, deleting.labels, true);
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
