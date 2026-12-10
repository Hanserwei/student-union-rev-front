import { DownloadOutlined, FileExcelOutlined, StopOutlined } from "@ant-design/icons";
import { Button, Popconfirm, Space, Typography } from "antd";
import { type ReactElement, useState } from "react";
import type { TransferArtifactKind } from "../api/native-download";
import { isActiveTransferStatus, type TransferJob } from "../schemas/transfer";

interface TransferJobActionsCellProps {
  job: TransferJob;
  cancellingId: string | null;
  downloadingKey: string | null;
  onCancel: (id: string, expectedVersion: number) => void;
  onDownload: (job: TransferJob, kind: TransferArtifactKind) => void;
}

export function TransferJobActionsCell({
  job,
  cancellingId,
  downloadingKey,
  onCancel,
  onDownload,
}: TransferJobActionsCellProps): ReactElement {
  const active = isActiveTransferStatus(job.status);
  const jobId = job.id ?? "";
  // 确认框打开后轮询仍可能推进版本。只允许取消管理员打开确认框时看到的版本。
  const [expectedVersion, setExpectedVersion] = useState<number>();

  return (
    <Space size="small" wrap>
      {active && jobId && (
        <Popconfirm
          title="确认取消该任务？"
          description={
            job.direction === "IMPORT"
              ? "已提交的导入批次会保留，未执行批次将立即停止。"
              : "将停止正在生成的导出文件并释放队列名额。"
          }
          okText="确认取消"
          cancelText="暂不取消"
          onOpenChange={(open) => setExpectedVersion(open ? job.version : undefined)}
          onConfirm={() => {
            if (expectedVersion !== undefined) onCancel(jobId, expectedVersion);
          }}
        >
          <Button
            size="small"
            danger
            autoInsertSpace={false}
            icon={<StopOutlined aria-hidden="true" />}
            loading={cancellingId === jobId}
            disabled={Boolean(cancellingId && cancellingId !== jobId)}
          >
            取消任务
          </Button>
        </Popconfirm>
      )}
      {job.resultAvailable && jobId && (
        <Button
          size="small"
          type="primary"
          autoInsertSpace={false}
          icon={<DownloadOutlined aria-hidden="true" />}
          loading={downloadingKey === `${jobId}:result`}
          disabled={Boolean(downloadingKey && downloadingKey !== `${jobId}:result`)}
          onClick={() => onDownload(job, "result")}
        >
          下载结果
        </Button>
      )}
      {job.errorsAvailable && jobId && (
        <Button
          size="small"
          autoInsertSpace={false}
          icon={<FileExcelOutlined aria-hidden="true" />}
          loading={downloadingKey === `${jobId}:errors`}
          disabled={Boolean(downloadingKey && downloadingKey !== `${jobId}:errors`)}
          onClick={() => onDownload(job, "errors")}
        >
          下载错误明细 Excel
        </Button>
      )}
      {!active && !job.resultAvailable && !job.errorsAvailable && (
        <Typography.Text type="secondary" className="text-xs">
          无可用操作
        </Typography.Text>
      )}
    </Space>
  );
}
