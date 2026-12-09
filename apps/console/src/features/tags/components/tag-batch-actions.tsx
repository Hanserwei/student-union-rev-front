import { App, Checkbox, Typography } from "antd";
import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  BatchConfirmDialog,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { batchDeleteTags, batchUpdateTagStatus } from "../api/batch";
import type { Tag as TagItem } from "../api/tags";
import { TagBatchCreateModal } from "./tag-batch-create-modal";

const MAX_TAG_SELECTION = 100;

interface PendingStatusAction {
  title: string;
  description: string;
  danger: boolean;
  patch: { enabled: boolean } | { quickFilter: boolean };
  rows: readonly TagItem[];
  labels: ReadonlyMap<string, string>;
}

interface PendingDelete {
  rows: readonly TagItem[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 标签分组详情内的全选栏、批量操作条与批量新增弹窗入参。 */
export interface TagBatchActionsProps {
  groupId: string | undefined;
  groupName: string;
  displayedTags: readonly TagItem[];
  selection: TableSelectionController<TagItem>;
  batchCreateOpen: boolean;
  onCloseBatchCreate: () => void;
  onRefresh: () => Promise<void>;
}

function tagLabel(tag: TagItem): string {
  if (tag.name && tag.code) return `${tag.name}（${tag.code}）`;
  return tag.name || tag.code || tag.id || "未知标签";
}

function buildLabelMap(rows: readonly TagItem[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.id) map.set(row.id, tagLabel(row));
  }
  return map;
}

/**
 * 标签字典分组详情的批量能力控制器：
 * - 组内顶部全选框与批量启停、批量快捷筛选、批量删除操作栏；
 * - 批量新增标签弹窗与统一的 `BatchResultModal` 回执展示。
 */
export function TagBatchActions({
  groupId,
  groupName,
  displayedTags,
  selection,
  batchCreateOpen,
  onCloseBatchCreate,
  onRefresh,
}: TagBatchActionsProps): ReactElement {
  const { message } = App.useApp();
  const [confirming, setConfirming] = useState<PendingStatusAction | null>(null);
  const [deleting, setDeleting] = useState<PendingDelete | null>(null);
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);

  const selectableIds = displayedTags
    .map((tag) => tag.id)
    .filter((id): id is string => Boolean(id));
  const maxSelectable = Math.min(selectableIds.length, MAX_TAG_SELECTION);
  const allSelected = maxSelectable > 0 && selection.selectedCount === maxSelectable;
  const indeterminate = selection.selectedCount > 0 && !allSelected;

  function toggleAll(checked: boolean): void {
    if (!checked) {
      selection.clear();
      return;
    }
    if (selectableIds.length > MAX_TAG_SELECTION) {
      message.warning(
        `单次批量操作最多选择 ${MAX_TAG_SELECTION} 项，已截取前 ${MAX_TAG_SELECTION} 项`,
      );
      selection.setSelectedKeys(selectableIds.slice(0, MAX_TAG_SELECTION));
      return;
    }
    selection.setSelectedKeys(selectableIds);
  }

  function openStatus(
    title: string,
    description: string,
    patch: { enabled: boolean } | { quickFilter: boolean },
    danger = false,
  ): void {
    setConfirming({
      title,
      description,
      danger,
      patch,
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

  async function finalizeSelectionBatch(
    actionLabel: string,
    result: BatchOperationResult,
    labels: ReadonlyMap<string, string>,
  ): Promise<void> {
    selection.pruneSucceeded(result);
    setFeedback({ actionLabel, result, labels });
    await onRefresh();
  }

  const count = selection.selectedCount;
  const busy = Boolean(confirming || deleting);

  return (
    <>
      {selectableIds.length > 0 && (
        <div className="grid gap-2 border-b border-[var(--ant-color-border-secondary)] px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Checkbox
              checked={allSelected}
              indeterminate={indeterminate}
              disabled={busy}
              onChange={(event) => toggleAll(event.target.checked)}
            >
              全选本组标签
            </Checkbox>
            <Typography.Text type="secondary" className="text-xs tabular-nums">
              共 {displayedTags.length} 个标签
            </Typography.Text>
          </div>
          <BatchActionBar
            selectedCount={count}
            busy={busy}
            onClear={selection.clear}
            actions={[
              {
                key: "enable",
                label: "批量启用",
                primary: true,
                onClick: () =>
                  openStatus(
                    "批量启用标签",
                    `确定启用已选的 ${count} 个标签吗？启用后可供车库档案与专区筛选使用。`,
                    { enabled: true },
                  ),
              },
              {
                key: "disable",
                label: "批量停用",
                danger: true,
                onClick: () =>
                  openStatus(
                    "批量停用标签",
                    `确定停用已选的 ${count} 个标签吗？停用后新档案与前台筛选将不再展示这些标签。`,
                    { enabled: false },
                    true,
                  ),
              },
              {
                key: "quick-on",
                label: "开启快捷筛选",
                onClick: () =>
                  openStatus(
                    "批量开启快捷筛选",
                    `确定为已选的 ${count} 个标签开启快捷筛选入口吗？`,
                    { quickFilter: true },
                  ),
              },
              {
                key: "quick-off",
                label: "关闭快捷筛选",
                onClick: () =>
                  openStatus(
                    "批量关闭快捷筛选",
                    `确定为已选的 ${count} 个标签关闭快捷筛选入口吗？`,
                    { quickFilter: false },
                  ),
              },
              {
                key: "delete",
                label: "批量删除",
                danger: true,
                onClick: openDelete,
              },
            ]}
          />
        </div>
      )}
      {confirming && (
        <BatchConfirmDialog
          title={confirming.title}
          description={confirming.description}
          danger={confirming.danger}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void onRefresh()}
          onConfirm={async () => {
            const result = await batchUpdateTagStatus(confirming.rows, confirming.patch);
            await finalizeSelectionBatch(confirming.title, result, confirming.labels);
          }}
        />
      )}
      {deleting && (
        <ReasonDialog
          title="批量删除标签"
          description={`即将永久删除已选的 ${deleting.rows.length} 个标签，删除后不可恢复。仍被车库档案或主题专区引用的标签将返回 409 冲突并在结果明细中列出。`}
          onDismiss={() => setDeleting(null)}
          onRefresh={() => void onRefresh()}
          onConfirm={async (reason) => {
            const result = await batchDeleteTags(deleting.rows, reason);
            await finalizeSelectionBatch("批量删除标签", result, deleting.labels);
          }}
        />
      )}
      {batchCreateOpen && groupId && (
        <TagBatchCreateModal
          groupId={groupId}
          groupName={groupName}
          onClose={onCloseBatchCreate}
          onCompleted={async (result, labels) => {
            setFeedback({ actionLabel: "批量新增标签", result, labels });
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
