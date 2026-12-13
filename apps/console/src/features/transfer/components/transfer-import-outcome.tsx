import { FileExcelOutlined } from "@ant-design/icons";
import { Alert, Button, Space } from "antd";
import type { ReactElement } from "react";
import type { TransferJobActionsResult } from "../hooks/use-transfer-job-actions";
import {
  isActiveTransferStatus,
  isBundlePreview,
  TRANSFER_STATUS_META,
  type TransferJob,
  transferDatasetLabel,
} from "../schemas/transfer";

interface TransferImportOutcomeProps {
  job: TransferJob;
  downloadingKey: string | null;
  onDownload: TransferJobActionsResult["downloadArtifact"];
}

export function TransferImportOutcome({
  job,
  downloadingKey,
  onDownload,
}: TransferImportOutcomeProps): ReactElement | null {
  if (job.direction !== "IMPORT" || !job.status || isActiveTransferStatus(job.status)) return null;
  const preview = isBundlePreview(job);
  const passed = Math.max(0, job.processedRows - job.failedRows).toLocaleString("zh-CN");
  return (
    <Alert
      type={job.failedRows > 0 || job.status !== "SUCCEEDED" ? "warning" : "success"}
      showIcon
      title={`最近${preview ? "预检" : "导入"}任务（${transferDatasetLabel(job.dataset)}）${TRANSFER_STATUS_META[job.status].label}`}
      description={
        <Space size="middle" wrap align="center">
          <span>
            已处理 {job.processedRows.toLocaleString("zh-CN")} 行 · {preview ? "预检通过" : "成功"}{" "}
            {passed} 行 · 失败 {job.failedRows.toLocaleString("zh-CN")} 行
          </span>
          {job.errorsAvailable && (
            <Button
              size="small"
              type="primary"
              icon={<FileExcelOutlined aria-hidden="true" />}
              loading={downloadingKey === `${job.id}:errors`}
              onClick={() => void onDownload(job, "errors")}
            >
              下载错误明细 Excel
            </Button>
          )}
        </Space>
      }
    />
  );
}
