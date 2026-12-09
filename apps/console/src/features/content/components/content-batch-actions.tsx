import { useQueryClient } from "@tanstack/react-query";
import { Form } from "antd";
import { type ReactElement, useId, useState } from "react";
import {
  BatchActionBar,
  BatchConfirmDialog,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ConsoleDatePicker } from "../../../lib/date-picker";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { batchDeleteContent, refreshAfterContentBatch } from "../api/batch";
import { type ContentRow, contentKey } from "../api/queries";
import { type ContentKind, contentLabels } from "../schemas/kinds";
import { utcInput, utcIso } from "../schemas/time";
import {
  buildContentBatchActions,
  buildContentLabelMap,
  type ContentBatchAction,
  type PendingContentBatch,
  runContentBatchAction,
} from "./content-batch-config";

interface PendingDelete {
  rows: readonly ContentRow[];
  labels: ReadonlyMap<string, string>;
}

interface BatchFeedback {
  actionLabel: string;
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 内容列表批量操作条与配套确认/结果弹窗入参。 */
export interface ContentBatchActionsProps {
  kind: ContentKind;
  /** 当前列表筛选的城市代码；为空表示全站/不限城市范围。 */
  cityCode: string;
  selection: TableSelectionController<ContentRow>;
}

/**
 * 内容管理四件套（通知条、公告、娱乐文章、FAQ）的批量操作组件。
 * 统一串联勾选工具条、二次确认/理由弹窗、批量请求及结果明细展示。
 */
export function ContentBatchActions({
  kind,
  cityCode,
  selection,
}: ContentBatchActionsProps): ReactElement {
  const client = useQueryClient();
  const publishDateId = useId();
  const [confirming, setConfirming] = useState<PendingContentBatch | null>(null);
  const [deleting, setDeleting] = useState<PendingDelete | null>(null);
  const [publishedAt, setPublishedAt] = useState("");
  const [feedback, setFeedback] = useState<BatchFeedback | null>(null);
  const label = contentLabels[kind];

  const schedulePublish =
    confirming?.action === "publish" && (kind === "announcements" || kind === "entertainments");
  const publishAtCheck = schedulePublish && publishedAt ? utcInput.safeParse(publishedAt) : null;
  const publishAtError =
    publishAtCheck && !publishAtCheck.success ? publishAtCheck.error.issues[0]?.message : undefined;

  function openConfirm(
    action: ContentBatchAction,
    title: string,
    description: string,
    danger = false,
  ): void {
    setPublishedAt("");
    setConfirming({
      action,
      title,
      description,
      danger,
      rows: [...selection.selectedRows],
      labels: buildContentLabelMap(selection.selectedRows),
    });
  }

  function openDelete(): void {
    setDeleting({
      rows: [...selection.selectedRows],
      labels: buildContentLabelMap(selection.selectedRows),
    });
  }

  async function finalizeBatch(
    actionLabel: string,
    result: BatchOperationResult,
    labels: ReadonlyMap<string, string>,
    deleted: boolean,
  ): Promise<void> {
    selection.pruneSucceeded(result);
    setFeedback({ actionLabel, result, labels });
    await refreshAfterContentBatch(client, kind, result, deleted);
  }

  const actions = buildContentBatchActions(kind, selection.selectedCount, openConfirm, openDelete);

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={Boolean(confirming || deleting)}
        actions={actions}
        onClear={selection.clear}
      />
      {confirming && (
        <BatchConfirmDialog
          title={confirming.title}
          description={confirming.description}
          danger={confirming.danger}
          confirmDisabled={Boolean(publishAtError)}
          onCancel={() => setConfirming(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: contentKey })}
          onConfirm={async () => {
            const iso = schedulePublish && publishedAt ? utcIso(publishedAt) : null;
            const result = await runContentBatchAction(kind, confirming, cityCode, iso);
            await finalizeBatch(confirming.title, result, confirming.labels, false);
          }}
        >
          {schedulePublish && (
            <Form.Item
              layout="vertical"
              label="预约发布时间（UTC，可选）"
              htmlFor={publishDateId}
              className="mb-0!"
              validateStatus={publishAtError ? "error" : ""}
              {...(publishAtError ? { help: publishAtError } : {})}
            >
              <ConsoleDatePicker
                id={publishDateId}
                timeZone="UTC"
                value={publishedAt}
                onValueChange={setPublishedAt}
                status={publishAtError ? "error" : undefined}
              />
            </Form.Item>
          )}
        </BatchConfirmDialog>
      )}
      {deleting && (
        <ReasonDialog
          title={`批量删除${label}`}
          description={`即将永久删除已选的 ${deleting.rows.length} 条${label}，删除后不可恢复。启用中或已发布的条目将被后端拒绝并在结果明细中列出。`}
          onDismiss={() => setDeleting(null)}
          onRefresh={() => void client.invalidateQueries({ queryKey: contentKey })}
          onConfirm={async (reason) => {
            const result = await batchDeleteContent(kind, deleting.rows, reason);
            await finalizeBatch(`批量删除${label}`, result, deleting.labels, true);
          }}
        />
      )}
      <BatchResultModal
        actionLabel={feedback?.actionLabel ?? ""}
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void client.invalidateQueries({ queryKey: contentKey })}
      />
    </>
  );
}
