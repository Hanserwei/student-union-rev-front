import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Card, Col, Row, Skeleton, Space, Statistic, Typography } from "antd";
import { type ReactElement, useEffect } from "react";
import { catalogKeys } from "../../../lib/catalog-keys";
import { ProblemNotice } from "../../../lib/problem-notice";
import { TraceId } from "../../../lib/trace-id";
import { transferJobDetailOptions } from "../api/transfer";
import { useTransferJobActions } from "../hooks/use-transfer-job-actions";
import {
  formatTransferDuration,
  isActiveTransferStatus,
  isBundlePreview,
  transferDatasetLabel,
} from "../schemas/transfer";
import { TransferJobActionsCell } from "./transfer-job-actions-cell";
import { TransferStatusTag } from "./transfer-job-status";

interface TransferImportProgressCardProps {
  jobId: string;
  pollIntervalMs?: number | undefined;
}

export function TransferImportProgressCard({
  jobId,
  pollIntervalMs,
}: TransferImportProgressCardProps): ReactElement {
  const query = useQuery(transferJobDetailOptions(jobId, pollIntervalMs));
  const { cancelJob, downloadArtifact, cancellingId, downloadingKey } = useTransferJobActions();
  const client = useQueryClient();
  const job = query.data;
  useEffect(() => {
    // 取消和整体失败也可能保留先前提交的档案或字典。只在写入任务进入终态时更新后台列表。
    if (
      job?.dataset !== "catalog-bundle" ||
      isBundlePreview(job) ||
      isActiveTransferStatus(job.status)
    )
      return;
    for (const queryKey of Object.values(catalogKeys)) {
      void client.invalidateQueries({ queryKey });
    }
  }, [client, job]);
  if (query.error)
    return <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />;
  if (!job) return <Skeleton active />;
  const active = isActiveTransferStatus(job.status);
  const succeededRows = Math.max(0, job.processedRows - job.failedRows);

  return (
    <Card
      size="small"
      title={
        <Space size="small" wrap>
          <span>{isBundlePreview(job) ? "预检进度（不写入档案）" : "最近导入任务进度"}</span>
          <Typography.Text type="secondary" className="text-xs">
            {transferDatasetLabel(job.dataset)}
          </Typography.Text>
          <TransferStatusTag status={job.status} />
        </Space>
      }
      extra={
        (active || job.errorsAvailable) && (
          <TransferJobActionsCell
            job={job}
            cancellingId={cancellingId}
            downloadingKey={downloadingKey}
            onCancel={cancelJob}
            onDownload={downloadArtifact}
          />
        )
      }
    >
      <div className="grid gap-3 tabular-nums">
        <Row gutter={[12, 12]}>
          <Col xs={12} sm={6}>
            <Statistic title="已处理行数" value={job.processedRows} />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic
              title={isBundlePreview(job) ? "通过预检" : "成功行数"}
              value={succeededRows}
              styles={{ content: { color: "var(--ant-color-success)" } }}
            />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic
              title="失败行数"
              value={job.failedRows}
              styles={{
                content: {
                  color:
                    job.failedRows > 0
                      ? "var(--ant-color-error)"
                      : "var(--ant-color-text-secondary)",
                },
              }}
            />
          </Col>
          <Col xs={12} sm={6}>
            <Statistic title="耗时" value={formatTransferDuration(job.durationMs)} />
          </Col>
        </Row>

        {job.errorMessage && <Alert type="error" showIcon title={job.errorMessage} />}
        {job.status === "FAILED" && job.traceId && <TraceId value={job.traceId} />}

        {!active && job.errorsAvailable && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Typography.Text type="secondary" className="text-xs">
              检测到逐行校验失败记录，可下载错误明细 Excel 核对修正后重新导入。
            </Typography.Text>
          </div>
        )}
      </div>
    </Card>
  );
}
