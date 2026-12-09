import type { components } from "@student-union/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import {
  BatchActionBar,
  type BatchOperationResult,
  BatchResultModal,
  type TableSelectionController,
} from "../../../lib/batch";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { refreshAfterReview } from "../api/invalidate";
import { batchRejectReports } from "../api/reports";

type ReviewQueueItem = components["schemas"]["ReviewQueueItem"];

interface PendingReject {
  city: string;
  rows: readonly ReviewQueueItem[];
  labels: ReadonlyMap<string, string>;
}

interface RejectFeedback {
  result: BatchOperationResult;
  labels: ReadonlyMap<string, string>;
}

/** 报告审核队列批量驳回操作栏入参。 */
export interface ReportBatchRejectProps {
  /** 当前审核工作台选中的授权城市代码。 */
  city: string;
  selection: TableSelectionController<ReviewQueueItem>;
}

function queueItemLabel(row: ReviewQueueItem): string {
  const archive = [row.displayCode, row.stageName].filter(Boolean).join(" · ");
  if (archive) return archive;
  if (row.excerpt) return row.excerpt.slice(0, 32);
  return row.reportId ?? "未知报告";
}

function buildLabelMap(rows: readonly ReviewQueueItem[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.reportId) map.set(row.reportId, queueItemLabel(row));
  }
  return map;
}

/**
 * 报告审核队列的批量驳回操作条与弹窗。
 *
 * Why: 成年主体合规审核必须逐条人工核验三项合规确认，因此队列仅提供「批量驳回」，
 * 严禁提供任何批量通过或批量核验入口。
 */
export function ReportBatchReject({ city, selection }: ReportBatchRejectProps): ReactElement {
  const cache = useQueryClient();
  const [rejecting, setRejecting] = useState<PendingReject | null>(null);
  const [feedback, setFeedback] = useState<RejectFeedback | null>(null);

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={Boolean(rejecting)}
        onClear={selection.clear}
        actions={[
          {
            key: "reject",
            label: "批量驳回",
            danger: true,
            primary: true,
            onClick: () =>
              setRejecting({
                city,
                rows: [...selection.selectedRows],
                labels: buildLabelMap(selection.selectedRows),
              }),
          },
        ]}
      />
      {rejecting && (
        <ReasonDialog
          title="批量驳回报告"
          description={`即将在当前工作城市（${rejecting.city}）批量驳回已选的 ${rejecting.rows.length} 条待审核报告，统一驳回理由将写入每条报告的审核记录。`}
          onDismiss={() => setRejecting(null)}
          onRefresh={() => void refreshAfterReview(cache, rejecting.city, "reports")}
          onConfirm={async (reason) => {
            const result = await batchRejectReports(rejecting.city, rejecting.rows, reason);
            selection.pruneSucceeded(result);
            setFeedback({ result, labels: rejecting.labels });
            await refreshAfterReview(cache, rejecting.city, "reports");
          }}
        />
      )}
      <BatchResultModal
        actionLabel="批量驳回报告"
        result={feedback?.result ?? null}
        resolveLabel={(id) => feedback?.labels.get(id) ?? id}
        onClose={() => setFeedback(null)}
        onRefresh={() => void refreshAfterReview(cache, city, "reports")}
      />
    </>
  );
}
