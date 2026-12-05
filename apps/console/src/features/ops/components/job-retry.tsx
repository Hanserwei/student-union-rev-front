import { useQueryClient } from "@tanstack/react-query";
import { Typography } from "antd";
import { type ReactElement, useEffect, useState } from "react";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { refreshOperations } from "../api/invalidate";
import { type MediaJob, mediaKey, retryJob } from "../api/media";

function unavailable(job: MediaJob, now: number): string | undefined {
  if (!job.jobId) return "缺少任务 ID";
  if (job.purgedAt) return "资产已销毁";
  if (job.status !== "FAILED") return "仅失败任务可重置";
  if (!(Date.parse(job.retentionExpiresAt ?? "") > now)) return "已超过有效保留期";
  return undefined;
}

export function JobRetry({ job }: { job: MediaJob }): ReactElement {
  const cache = useQueryClient();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    // 即使操作台长时间保持打开，也须在保留期结束时撤下重试权限。
    const deadline = Date.parse(job.retentionExpiresAt ?? "");
    if (job.status !== "FAILED" || job.purgedAt || !Number.isFinite(deadline) || deadline <= now)
      return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, Math.min(2147483647, deadline - Date.now())),
    );
    return () => window.clearTimeout(timer);
  }, [job.status, job.purgedAt, job.retentionExpiresAt, now]);
  const issue = unavailable(job, now);

  return (
    <div className="grid justify-items-start gap-1">
      <ReasonDialog
        conflictMessage="任务状态或资产保留期已变化，请核对后重试。"
        title="重置重试"
        description="保留期内的失败任务将重新排队，已尝试次数归零。"
        disabled={Boolean(issue)}
        onRefresh={() => void refreshOperations(cache, mediaKey)}
        onConfirm={async (reason) => {
          const currentIssue = unavailable(job, Date.now());
          if (currentIssue || !job.jobId) throw new Error(currentIssue ?? "缺少任务 ID");
          await retryJob(job.jobId, reason);
          await refreshOperations(cache, mediaKey);
        }}
      />
      {issue && (
        <Typography.Text type="secondary" className="text-xs">
          {issue}
        </Typography.Text>
      )}
    </div>
  );
}
