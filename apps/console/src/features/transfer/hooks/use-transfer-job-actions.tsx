import { ApiProblemError, isConflictError } from "@student-union/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { consoleSessionSignal } from "../../../lib/session-requests";
import { downloadTransferArtifact, type TransferArtifactKind } from "../api/native-download";
import { cancelTransferJob, transferKeys } from "../api/transfer";
import type { TransferJob } from "../schemas/transfer";

export interface TransferJobActionsResult {
  cancellingId: string | null;
  downloadingKey: string | null;
  cancelJob: (id: string, expectedVersion: number) => Promise<void>;
  downloadArtifact: (job: TransferJob, kind: TransferArtifactKind) => Promise<void>;
}

/**
 * 封装异步任务的乐观锁取消（含 409 冲突刷新）与原生流式下载交互反馈。
 */
export function useTransferJobActions(): TransferJobActionsResult {
  const { message, notification } = App.useApp();
  const queryClient = useQueryClient();
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  async function cancelJob(id: string, expectedVersion: number): Promise<void> {
    if (cancellingId) return;
    const signal = consoleSessionSignal(queryClient);
    setCancellingId(id);
    try {
      const updated = await cancelTransferJob(id, expectedVersion, signal);
      signal.throwIfAborted();
      queryClient.setQueryData(transferKeys.job(id), updated);
      message.success("已提交任务取消请求");
      await queryClient.invalidateQueries({ queryKey: transferKeys.all });
    } catch (error) {
      if (signal.aborted) return;
      if (isConflictError(error)) {
        notification.warning({
          title: "任务状态已更新",
          description: "任务已被其他操作更新，请核对最新进度后再取消。",
        });
        await queryClient.invalidateQueries({ queryKey: transferKeys.all });
      } else {
        notification.error({
          title: "取消任务失败",
          description: <ProblemNotice error={error} />,
          duration: error instanceof ApiProblemError && error.status >= 500 ? 0 : 8,
        });
      }
    } finally {
      setCancellingId(null);
    }
  }

  async function downloadArtifact(job: TransferJob, kind: TransferArtifactKind): Promise<void> {
    if (!job.id || downloadingKey) return;
    const signal = consoleSessionSignal(queryClient);
    const key = `${job.id}:${kind}`;
    setDownloadingKey(key);
    try {
      await downloadTransferArtifact({ job, kind, signal });
      message.success(
        kind === "errors" ? "已触发错误明细 Excel 浏览器下载" : "已触发导出结果浏览器下载",
      );
    } catch (error) {
      if (signal.aborted) return;
      notification.error({
        title: kind === "errors" ? "下载错误明细失败" : "下载导出成品失败",
        description: <ProblemNotice error={error} />,
        duration: error instanceof ApiProblemError && error.status >= 500 ? 0 : 8,
      });
      await queryClient.invalidateQueries({ queryKey: transferKeys.all });
    } finally {
      setDownloadingKey(null);
    }
  }

  return { cancellingId, downloadingKey, cancelJob, downloadArtifact };
}
