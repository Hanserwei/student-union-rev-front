import { FileExcelOutlined, ReloadOutlined, SyncOutlined } from "@ant-design/icons";
import { formatLocal, formatUtc } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Select, Space, Switch, Typography } from "antd";
import type { ReactElement } from "react";
import { DataTable } from "../../../lib/data-table";
import { transferJobsOptions } from "../api/transfer";
import { useTransferJobActions } from "../hooks/use-transfer-job-actions";
import {
  formatTransferBytes,
  formatTransferDuration,
  isActiveTransferStatus,
  TRANSFER_POLL_INTERVAL_MS,
  TRANSFER_STATUS_META,
  type TransferSearch,
  type TransferStatus,
  transferDatasetLabel,
} from "../schemas/transfer";
import { TransferDatasetSummary } from "./transfer-dataset-summary";
import { TransferJobActionsCell } from "./transfer-job-actions-cell";
import { TransferProgressSummary } from "./transfer-job-progress";
import { TransferStatusTag } from "./transfer-job-status";

export interface TransferJobTableProps {
  status?: TransferStatus | undefined;
  mine?: boolean | undefined;
  currentUserId?: string | undefined;
  page: number;
  size: number;
  highlightJobId?: string | null | undefined;
  pollIntervalMs?: number | undefined;
  onFilterChange: (patch: Partial<TransferSearch>, replace?: boolean) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: { value: TransferStatus; label: string }[] = (
  Object.entries(TRANSFER_STATUS_META) as [TransferStatus, { label: string }][]
).map(([value, meta]) => ({ value, label: meta.label }));

export function TransferJobTable({
  status,
  mine = false,
  currentUserId,
  page,
  size,
  highlightJobId,
  pollIntervalMs = TRANSFER_POLL_INTERVAL_MS,
  onFilterChange,
  onReset,
}: TransferJobTableProps): ReactElement {
  const { cancellingId, downloadingKey, cancelJob, downloadArtifact } = useTransferJobActions();

  const missingCreator = mine && !currentUserId;
  const jobsQuery = useQuery({
    ...transferJobsOptions(
      {
        status: status ?? null,
        createdBy: mine ? (currentUserId ?? null) : null,
        page,
        size,
      },
      pollIntervalMs,
    ),
    enabled: !missingCreator,
  });
  if (missingCreator) {
    return (
      <Alert
        type="warning"
        showIcon
        title="当前会话缺少用户编号，无法查询本人创建的任务。"
        action={
          <Button onClick={() => onFilterChange({ mine: undefined, page: 0 })}>查看全部任务</Button>
        }
      />
    );
  }

  const rows = jobsQuery.error ? [] : (jobsQuery.data?.items ?? []);
  const activeCount = rows.filter((item) => isActiveTransferStatus(item.status)).length;
  const highlightedJob = highlightJobId
    ? rows.find((item) => item.id === highlightJobId)
    : undefined;

  return (
    <div className="grid min-w-0 gap-3 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Space size="small" wrap>
          <Select<TransferStatus | null>
            aria-label="按任务状态筛选"
            allowClear
            placeholder="全部状态"
            className="w-36"
            value={status ?? null}
            options={STATUS_OPTIONS}
            onChange={(next) => onFilterChange({ status: next ?? undefined, page: 0 })}
          />
          {currentUserId && (
            <Space size={6}>
              <Switch
                size="small"
                checked={mine}
                aria-label="仅看我创建的任务"
                onChange={(checked) => onFilterChange({ mine: checked || undefined, page: 0 })}
              />
              <Typography.Text className="text-xs">仅看我创建的</Typography.Text>
            </Space>
          )}
        </Space>
        <Space size="small" wrap>
          {activeCount > 0 && (
            <Typography.Text type="secondary" className="text-xs">
              <SyncOutlined spin aria-hidden="true" className="mr-1" />
              {activeCount} 个任务进行中，自动轮询进度
            </Typography.Text>
          )}
          <Button
            size="small"
            autoInsertSpace={false}
            icon={<ReloadOutlined aria-hidden="true" />}
            loading={jobsQuery.isFetching && !jobsQuery.isPending}
            onClick={() => void jobsQuery.refetch()}
          >
            刷新进度
          </Button>
        </Space>
      </div>

      {highlightedJob?.status &&
        highlightedJob.direction === "IMPORT" &&
        !isActiveTransferStatus(highlightedJob.status) && (
          <Alert
            type={
              highlightedJob.failedRows > 0 ||
              highlightedJob.status === "FAILED" ||
              highlightedJob.status === "CANCELLED"
                ? "warning"
                : "success"
            }
            showIcon
            title={`最近导入任务（${transferDatasetLabel(highlightedJob.dataset)}）${TRANSFER_STATUS_META[highlightedJob.status].label}`}
            description={
              <Space size="middle" wrap align="center">
                <span>
                  已处理 {highlightedJob.processedRows.toLocaleString("zh-CN")} 行 · 成功{" "}
                  {Math.max(
                    0,
                    highlightedJob.processedRows - highlightedJob.failedRows,
                  ).toLocaleString("zh-CN")}{" "}
                  行 · 失败 {highlightedJob.failedRows.toLocaleString("zh-CN")} 行
                </span>
                {highlightedJob.errorsAvailable && (
                  <Button
                    size="small"
                    type="primary"
                    autoInsertSpace={false}
                    icon={<FileExcelOutlined aria-hidden="true" />}
                    loading={downloadingKey === `${highlightedJob.id}:errors`}
                    onClick={() => void downloadArtifact(highlightedJob, "errors")}
                  >
                    下载错误明细 Excel
                  </Button>
                )}
              </Space>
            }
          />
        )}

      <DataTable
        rows={rows}
        rowKey={(job) => job.id ?? `${job.dataset}-${job.createdAt}`}
        rowClassName={(job) =>
          job.id && job.id === highlightJobId ? "bg-[var(--ant-color-primary-bg)]" : ""
        }
        loading={jobsQuery.isPending}
        error={jobsQuery.error}
        onRetry={() => void jobsQuery.refetch()}
        emptyText="当前条件下暂无异步导入导出任务。"
        {...(status || mine ? { onReset } : {})}
        pagination={{
          page,
          size,
          totalElements: jobsQuery.data?.totalElements,
          revalidating: jobsQuery.fetchStatus !== "idle",
          onChange: (nextPage, nextSize, replace) =>
            onFilterChange({ page: nextPage, size: nextSize }, replace),
        }}
        columns={[
          {
            id: "dataset",
            header: "方向 / 数据集 / 格式",
            cell: (job) => <TransferDatasetSummary job={job} />,
          },
          {
            id: "status",
            header: "状态与进度",
            cell: (job) => (
              <Space orientation="vertical" size={4}>
                <TransferStatusTag status={job.status} />
                <TransferProgressSummary job={job} />
              </Space>
            ),
          },
          {
            id: "metrics",
            header: "文件大小 / 耗时",
            cell: (job) => (
              <Space orientation="vertical" size={2} className="whitespace-nowrap text-xs">
                <div>大小：{formatTransferBytes(job.fileSizeBytes)}</div>
                <Typography.Text type="secondary">
                  耗时：{formatTransferDuration(job.durationMs)}
                </Typography.Text>
              </Space>
            ),
          },
          {
            id: "createdAt",
            header: "创建时间",
            cell: (job) =>
              job.createdAt ? (
                <time dateTime={job.createdAt} className="block whitespace-nowrap text-xs">
                  {formatLocal(job.createdAt)}
                  <Typography.Text type="secondary" className="block text-xs">
                    UTC {formatUtc(job.createdAt)}
                  </Typography.Text>
                </time>
              ) : (
                "—"
              ),
          },
          {
            id: "actions",
            header: "操作",
            cell: (job) => (
              <TransferJobActionsCell
                job={job}
                cancellingId={cancellingId}
                downloadingKey={downloadingKey}
                onCancel={cancelJob}
                onDownload={downloadArtifact}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
