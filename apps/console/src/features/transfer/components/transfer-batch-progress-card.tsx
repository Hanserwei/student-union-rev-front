import { FileExcelOutlined } from "@ant-design/icons";
import { useQueries } from "@tanstack/react-query";
import { Button, Card, Skeleton, Typography } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { transferJobDetailOptions } from "../api/transfer";
import { useCatalogImportRefresh } from "../hooks/use-catalog-import-refresh";
import { useTransferJobActions } from "../hooks/use-transfer-job-actions";
import type { ImportTracking } from "../schemas/import-queue";
import { TransferProgressSummary } from "./transfer-job-progress";
import { TransferStatusTag } from "./transfer-job-status";

interface TransferBatchProgressCardProps {
  tracking: ImportTracking;
  pollIntervalMs?: number | undefined;
}

/** 按回执编号追踪整个批次，不受任务列表分页或其他管理员提交任务的影响。 */
export function TransferBatchProgressCard({
  tracking,
  pollIntervalMs,
}: TransferBatchProgressCardProps): ReactElement {
  const queries = useQueries({
    queries: tracking.jobs.map(({ id }) => transferJobDetailOptions(id, pollIntervalMs)),
  });
  const jobs = queries.flatMap((query) => query.data ?? []);
  useCatalogImportRefresh(tracking.preview ? undefined : jobs);
  const { downloadingKey, downloadArtifact } = useTransferJobActions();
  const running = jobs.filter((job) => job.status === "RUNNING").length;
  const pending = jobs.filter((job) => job.status === "PENDING").length;
  const failedRows = jobs.reduce((total, job) => total + job.failedRows, 0);
  const completed = jobs.filter((job) => job.status === "SUCCEEDED").length;
  const failed = jobs.filter((job) => job.status === "FAILED").length;
  const cancelled = jobs.filter((job) => job.status === "CANCELLED").length;

  return (
    <Card size="small" title={tracking.preview ? "批量预检进度（不写入档案）" : "批量导入进度"}>
      <div className="@container grid min-w-0 grid-cols-1 gap-3 tabular-nums">
        <div role="status" className="flex flex-wrap gap-x-3 gap-y-1">
          <span>
            共 {tracking.jobs.length} 个任务 · 运行中 {running} · 已完成 {completed} · 失败 {failed}
          </span>
          {pending > 0 && <span>排队中 {pending}</span>}
          {cancelled > 0 && <span>已取消 {cancelled}</span>}
          {failedRows > 0 && (
            <Typography.Text type="danger">
              累计失败 {failedRows.toLocaleString("zh-CN")} 行
            </Typography.Text>
          )}
        </div>
        <ol
          aria-label="本批任务"
          className="scrollbar-thin m-0 grid max-h-96 grid-cols-1 divide-y divide-[var(--ant-color-split)] overflow-y-auto p-0"
        >
          {tracking.jobs.map(({ id, name }, index) => {
            const query = queries[index];
            const job = query?.data;
            return (
              <li
                key={id}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 @xl:grid-cols-[minmax(0,1fr)_5rem_minmax(10rem,1fr)_8rem]"
              >
                <div className="grid min-w-0">
                  <span className="truncate font-medium" title={name}>
                    {name}
                  </span>
                  <Typography.Text type="secondary" className="truncate text-xs" title={id}>
                    {id}
                  </Typography.Text>
                </div>
                {job && (
                  <div className="justify-self-end @xl:justify-self-start">
                    <TransferStatusTag status={job.status} />
                  </div>
                )}
                {query?.error ? (
                  <div className="col-span-full">
                    <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />
                  </div>
                ) : !job ? (
                  <Skeleton.Input active size="small" />
                ) : (
                  <>
                    <TransferProgressSummary job={job} />
                    {job.errorsAvailable && (
                      <Button
                        size="small"
                        className="touch-target justify-self-end"
                        icon={<FileExcelOutlined aria-hidden="true" />}
                        loading={downloadingKey === `${id}:errors`}
                        disabled={Boolean(downloadingKey && downloadingKey !== `${id}:errors`)}
                        onClick={() => void downloadArtifact(job, "errors")}
                      >
                        下载错误回执
                      </Button>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </Card>
  );
}
