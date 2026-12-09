import { useQueryClient } from "@tanstack/react-query";
import { Form, Radio } from "antd";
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
  batchAvailabilityListings,
  batchDeleteListings,
  batchPublishListings,
  batchUnpublishListings,
  type ListingAvailabilityTarget,
  type ListingBatchRow,
  refreshAfterListingBatch,
} from "../api/batch";
import { listingKey } from "../api/queries";

const AVAILABILITY_OPTIONS: { label: string; value: ListingAvailabilityTarget }[] = [
  { label: "营业中", value: "OPEN" },
  { label: "休息中", value: "RESTING" },
  { label: "未知", value: "UNKNOWN" },
];

type ConfirmKind = "publish" | "availability";
type ReasonKind = "unpublish" | "delete";

interface PendingConfirm {
  kind: ConfirmKind;
  rows: readonly ListingBatchRow[];
  labels: ReadonlyMap<string, string>;
}

interface PendingReason {
  kind: ReasonKind;
  rows: readonly ListingBatchRow[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 车库档案列表批量操作条与确认弹窗入参。 */
export interface ListingBatchActionsProps {
  /** 当前列表筛选的城市代码；为空表示不限定城市范围。 */
  cityCode: string;
  selection: TableSelectionController<ListingBatchRow>;
}

function listingLabel(row: ListingBatchRow): string {
  const parts = [row.displayCode, row.stageName].filter(Boolean);
  if (parts.length > 0) return parts.join(" · ");
  return row.id ?? "未知档案";
}

function buildLabelMap(rows: readonly ListingBatchRow[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.id) map.set(row.id, listingLabel(row));
  }
  return map;
}

/**
 * 车库档案列表批量操作栏与配套弹窗。
 * 支持批量发布、批量下架、批量切换营业状态与批量删除，完成后同步刷新档案列表与顶部 4 张统计卡片。
 */
export function ListingBatchActions({
  cityCode,
  selection,
}: ListingBatchActionsProps): ReactElement {
  const client = useQueryClient();
  const [confirming, setConfirming] = useState<PendingConfirm | null>(null);
  const [reasoning, setReasoning] = useState<PendingReason | null>(null);
  const [availabilityStatus, setAvailabilityStatus] = useState<ListingAvailabilityTarget>("OPEN");
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  function openConfirm(kind: ConfirmKind): void {
    if (kind === "availability") setAvailabilityStatus("OPEN");
    setConfirming({
      kind,
      rows: [...selection.selectedRows],
      labels: buildLabelMap(selection.selectedRows),
    });
  }

  function openReason(kind: ReasonKind): void {
    setReasoning({
      kind,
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
    await refreshAfterListingBatch(client, result, deleted);
  }

  const count = selection.selectedCount;
  const confirmTitle = confirming?.kind === "availability" ? "批量切换营业状态" : "批量发布档案";
  const confirmDescription =
    confirming?.kind === "availability"
      ? `即将为已选的 ${confirming.rows.length} 条档案统一切换营业状态。`
      : `确定发布已选的 ${confirming?.rows.length ?? 0} 条档案吗？未通过合规核验的档案将被后端拒绝并在结果明细中列出。`;

  return (
    <>
      <BatchActionBar
        selectedCount={count}
        busy={Boolean(confirming || reasoning)}
        onClear={selection.clear}
        actions={[
          {
            key: "publish",
            label: "批量发布",
            primary: true,
            onClick: () => openConfirm("publish"),
          },
          {
            key: "unpublish",
            label: "批量下架",
            danger: true,
            onClick: () => openReason("unpublish"),
          },
          {
            key: "availability",
            label: "批量切换营业状态",
            onClick: () => openConfirm("availability"),
          },
          {
            key: "delete",
            label: "批量删除",
            danger: true,
            onClick: () => openReason("delete"),
          },
        ]}
      />
      {confirming && (
        <BatchConfirmDialog
          title={confirmTitle}
          description={confirmDescription}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: listingKey })}
          onConfirm={async () => {
            const result =
              confirming.kind === "availability"
                ? await batchAvailabilityListings(confirming.rows, cityCode, availabilityStatus)
                : await batchPublishListings(confirming.rows, cityCode);
            await finalize(confirmTitle, result, confirming.labels, false);
          }}
        >
          {confirming.kind === "availability" && (
            <Form.Item layout="vertical" label="目标营业状态" className="mb-0!">
              <Radio.Group
                value={availabilityStatus}
                options={AVAILABILITY_OPTIONS}
                onChange={(event) =>
                  setAvailabilityStatus(event.target.value as ListingAvailabilityTarget)
                }
              />
            </Form.Item>
          )}
        </BatchConfirmDialog>
      )}
      {reasoning && (
        <ReasonDialog
          title={reasoning.kind === "delete" ? "批量删除档案" : "批量下架档案"}
          description={
            reasoning.kind === "delete"
              ? `即将永久删除已选的 ${reasoning.rows.length} 条档案，删除后不可恢复。仅草稿或已下架且无关联报告的档案可删除，其余条目将被后端拒绝并在结果明细中列出。`
              : `即将下架已选的 ${reasoning.rows.length} 条档案，下架后将停止公开展示。未发布的条目将在结果明细中说明。`
          }
          onDismiss={() => setReasoning(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: listingKey })}
          onConfirm={async (reason) => {
            const deleted = reasoning.kind === "delete";
            const actionLabel = deleted ? "批量删除档案" : "批量下架档案";
            const result = deleted
              ? await batchDeleteListings(reasoning.rows, cityCode, reason)
              : await batchUnpublishListings(reasoning.rows, cityCode, reason);
            await finalize(actionLabel, result, reasoning.labels, deleted);
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void client.invalidateQueries({ queryKey: listingKey })}
      />
    </>
  );
}
