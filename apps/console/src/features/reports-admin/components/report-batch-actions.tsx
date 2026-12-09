import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  BatchConfirmDialog,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { batchPinReports, type ReportRow, reportAdminKey } from "../api/admin-reports";

interface PendingPin {
  pinned: boolean;
  title: string;
  description: string;
  rows: readonly ReportRow[];
  labels: ReadonlyMap<string, string>;
}

interface PinFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 全站报告批量置顶操作栏入参。 */
export interface ReportBatchActionsProps {
  /** 当前列表筛选的城市代码；未筛选时省略以允许跨城批量调整。 */
  cityCode: string | undefined;
  selection: TableSelectionController<ReportRow>;
}

function reportLabel(row: ReportRow): string {
  const parts = [row.displayCode, row.stageName].filter(Boolean);
  if (parts.length > 0) return parts.join(" · ");
  return row.reportId ?? "未知报告";
}

function buildLabelMap(rows: readonly ReportRow[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.reportId) map.set(row.reportId, reportLabel(row));
  }
  return map;
}

/**
 * 全站报告列表的批量置顶与批量取消置顶组件。
 * 仅对已勾选的可置顶报告发起 `POST /api/v1/admin/reports/batch-pin`，完成后同步刷新全站列表、统计与关联城市审核队列。
 */
export function ReportBatchActions({ cityCode, selection }: ReportBatchActionsProps): ReactElement {
  const cache = useQueryClient();
  const [confirming, setConfirming] = useState<PendingPin | null>(null);
  const [feedback, setFeedback] = useState<PinFeedback | null>(null);

  async function refreshAll(rows: readonly ReportRow[]): Promise<void> {
    const cities = new Set(rows.map((row) => row.cityCode).filter(Boolean));
    await Promise.all([
      cache.invalidateQueries({ queryKey: reportAdminKey }),
      ...[...cities].map((code) =>
        cache.invalidateQueries({ queryKey: ["console", "review", code, "reports"] }),
      ),
    ]);
  }

  function openConfirm(pinned: boolean): void {
    const count = selection.selectedCount;
    setConfirming({
      pinned,
      title: pinned ? "批量置顶报告" : "批量取消置顶",
      description: pinned
        ? `确定置顶已选的 ${count} 条报告吗？置顶报告将在对应档案的公开报告列表中优先展示。`
        : `确定取消置顶已选的 ${count} 条报告吗？取消置顶不会影响报告的公开可见状态。`,
      rows: [...selection.selectedRows],
      labels: buildLabelMap(selection.selectedRows),
    });
  }

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={Boolean(confirming)}
        onClear={selection.clear}
        actions={[
          {
            key: "pin",
            label: "批量置顶",
            primary: true,
            onClick: () => openConfirm(true),
          },
          {
            key: "unpin",
            label: "批量取消置顶",
            onClick: () => openConfirm(false),
          },
        ]}
      />
      {confirming && (
        <BatchConfirmDialog
          title={confirming.title}
          description={confirming.description}
          danger={!confirming.pinned}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void cache.invalidateQueries({ queryKey: reportAdminKey })}
          onConfirm={async () => {
            const result = await batchPinReports(confirming.rows, confirming.pinned, cityCode);
            selection.pruneSucceeded(result);
            setFeedback({
              actionLabel: confirming.title,
              result,
              labels: confirming.labels,
            });
            await refreshAll(confirming.rows);
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void cache.invalidateQueries({ queryKey: reportAdminKey })}
      />
    </>
  );
}
