import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { catalogKeys } from "../../../lib/catalog-keys";
import { consoleSessionSignal } from "../../../lib/session-requests";
import { isActiveTransferStatus, isBundlePreview, type TransferJob } from "../schemas/transfer";

// 进度卡和任务列表可能同时看到同一终态。按会话记录刷新标记，退出时随信号一起释放。
const refreshes = new WeakMap<AbortSignal, Map<string, "waiting" | "refreshed">>();

/** 进度卡跟踪新提交的任务，列表只跟踪观察到执行过程的任务，避免浏览历史时反复刷新。 */
export function useCatalogImportRefresh(
  data: TransferJob | TransferJob[] | undefined,
  source: "submitted" | "history" = "submitted",
): void {
  const client = useQueryClient();
  useEffect(() => {
    if (!data) return;
    const session = consoleSessionSignal(client);
    const marks = refreshes.get(session) ?? new Map<string, "waiting" | "refreshed">();
    refreshes.set(session, marks);

    let changed = false;
    for (const job of Array.isArray(data) ? data : [data]) {
      const { id, status } = job;
      if (!id || !status || job.dataset !== "catalog-bundle" || isBundlePreview(job)) continue;
      if (marks.get(id) === "refreshed") continue;
      if (isActiveTransferStatus(status)) {
        marks.set(id, "waiting");
        continue;
      }
      if (source === "history" && !marks.has(id)) continue;
      // 失败和取消也可能保留已提交的批次。全行失败时无需刷新档案。
      if (job.processedRows <= job.failedRows) {
        marks.delete(id);
        continue;
      }
      marks.set(id, "refreshed");
      changed = true;
    }
    if (changed) {
      for (const queryKey of Object.values(catalogKeys)) {
        void client.invalidateQueries({ queryKey });
      }
    }
  }, [client, data, source]);
}
