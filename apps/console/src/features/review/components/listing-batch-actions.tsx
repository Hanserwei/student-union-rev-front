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
import { batchRevokeListings, batchVerifyListings, type ListingQueueRow } from "../api/listings";
import { ListingBatchVerifyDialog } from "./listing-batch-verify-dialog";

interface ListingBatchActionsProps {
  city: string;
  selection: TableSelectionController<ListingQueueRow>;
}

interface ReviewBatch {
  kind: "verify" | "revoke";
  rows: readonly ListingQueueRow[];
  labels: ReadonlyMap<string, string>;
}

const titles = { verify: "批量核验通过", revoke: "批量撤销核验" };

export function ListingBatchActions({ city, selection }: ListingBatchActionsProps): ReactElement {
  const cache = useQueryClient();
  const [pending, setPending] = useState<ReviewBatch>();
  const [feedback, setFeedback] = useState<ReviewBatch & { result: BatchOperationResult }>();

  function open(kind: ReviewBatch["kind"]): void {
    const rows = selection.selectedRows;
    const labels = new Map<string, string>();
    for (const row of rows) {
      if (row.id)
        labels.set(row.id, [row.displayCode, row.stageName].filter(Boolean).join(" · ") || row.id);
    }
    setPending({ kind, rows, labels });
  }

  function refresh(): void {
    void refreshAfterReview(cache, city, "listings");
  }

  function finish(batch: ReviewBatch, result: BatchOperationResult): void {
    selection.pruneSucceeded(result);
    setPending(undefined);
    setFeedback({ ...batch, result });
    refresh();
  }

  return (
    <>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        onClear={selection.clear}
        busy={Boolean(pending)}
        actions={[
          { key: "verify", label: titles.verify, primary: true, onClick: () => open("verify") },
          { key: "revoke", label: titles.revoke, danger: true, onClick: () => open("revoke") },
        ]}
      />
      {pending?.kind === "verify" && (
        <ListingBatchVerifyDialog
          city={city}
          labels={pending.labels}
          onDismiss={() => setPending(undefined)}
          onRefresh={refresh}
          onConfirm={async (payload) => {
            finish(pending, await batchVerifyListings(city, pending.rows, payload));
          }}
        />
      )}
      {pending?.kind === "revoke" && (
        <ReasonDialog
          title={titles.revoke}
          description={`即将撤销工作城市（${city}）已选的 ${pending.rows.length} 条档案的核验，并同步下架公开档案。统一撤销理由将写入每条审核记录。`}
          onDismiss={() => setPending(undefined)}
          onRefresh={refresh}
          onConfirm={async (reason) => {
            finish(pending, await batchRevokeListings(city, pending.rows, reason));
          }}
        />
      )}
      {feedback && (
        <BatchResultModal
          showAllItems
          actionLabel={titles[feedback.kind]}
          result={feedback.result}
          resolveLabel={(id) => feedback.labels.get(id) ?? id}
          onClose={() => setFeedback(undefined)}
          onRefresh={refresh}
        />
      )}
    </>
  );
}
