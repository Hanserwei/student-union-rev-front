import { Progress, Space, Typography } from "antd";
import type { ReactElement } from "react";
import { TraceId } from "../../../lib/trace-id";
import { isBundlePreview, type TransferJob } from "../schemas/transfer";

/** 展示已处理行数、失败行数及可选总行数进度条。 */
export function TransferProgressSummary({ job }: { job: TransferJob }): ReactElement {
  const succeededRows = Math.max(0, job.processedRows - job.failedRows);
  const total = job.totalRows ?? null;
  const percent =
    total && total > 0
      ? Math.min(100, Math.round((job.processedRows / total) * 100))
      : job.status === "SUCCEEDED"
        ? 100
        : undefined;

  return (
    <Space orientation="vertical" size={2} className="w-full min-w-36 tabular-nums">
      <div className="text-xs">
        <span>已处理 {job.processedRows.toLocaleString("zh-CN")} 行</span>
        {total !== null && total > 0 && (
          <Typography.Text type="secondary"> / {total.toLocaleString("zh-CN")} 行</Typography.Text>
        )}
      </div>
      {job.direction === "IMPORT" && (
        <div className="text-xs">
          <Typography.Text type="success">
            {isBundlePreview(job) ? "预检通过" : "成功"} {succeededRows.toLocaleString("zh-CN")}
          </Typography.Text>
          <Typography.Text type="secondary"> · </Typography.Text>
          <Typography.Text type={job.failedRows > 0 ? "danger" : "secondary"}>
            失败 {job.failedRows.toLocaleString("zh-CN")}
          </Typography.Text>
        </div>
      )}
      {job.direction === "EXPORT" && job.failedRows > 0 && (
        <Typography.Text type="danger" className="text-xs">
          失败 {job.failedRows.toLocaleString("zh-CN")} 行
        </Typography.Text>
      )}
      {percent !== undefined && (job.status === "RUNNING" || (total !== null && total > 0)) && (
        <Progress
          size="small"
          percent={percent}
          status={
            job.status === "FAILED"
              ? "exception"
              : job.status === "SUCCEEDED"
                ? "success"
                : job.status === "RUNNING"
                  ? "active"
                  : "normal"
          }
          showInfo={false}
          className="m-0!"
        />
      )}
      {job.status === "FAILED" && job.traceId && <TraceId value={job.traceId} />}
      {job.errorMessage && (
        <Typography.Text
          type="danger"
          className="block max-w-56 text-xs line-clamp-2"
          title={job.errorMessage}
        >
          {job.errorMessage}
        </Typography.Text>
      )}
    </Space>
  );
}
