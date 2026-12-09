import { formatUtc } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { useTableSelection } from "../../../lib/batch";
import { DataTable } from "../../../lib/data-table";
import { jobOptions, type MediaJob } from "../api/media";
import { JobRetry } from "./job-retry";
import { JobsBatchActions } from "./jobs-batch-actions";

const route = getRouteApi("/admin/ops/media");

const jobStatusColor = (status: MediaJob["status"]): string => {
  switch (status) {
    case "FAILED":
      return "error";
    case "PROCESSING":
      return "processing";
    case "PENDING":
      return "warning";
    case "SUCCEEDED":
      return "success";
    default:
      return "default";
  }
};

function jobSelectionDisabledReason(job: MediaJob): string | undefined {
  if (!job.jobId) return "缺少任务 ID，无法勾选";
  if (job.purgedAt) return "资产已销毁，无法批量重试";
  if (job.status !== "FAILED") return "仅失败（FAILED）状态且未销毁的任务允许批量重试";
  return undefined;
}

export function JobsTable(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const query = useQuery(jobOptions(search));
  const rows = query.data?.items ?? [];
  const { page = 0, size = 20 } = search;
  const selection = useTableSelection({
    rows,
    getRowKey: (row) => (jobSelectionDisabledReason(row) ? "" : (row.jobId ?? "")),
    resetKey: JSON.stringify(search),
  });

  return (
    <div className="grid min-w-0 gap-3">
      <JobsBatchActions key={selection.resetKey} selection={selection} />
      <DataTable<MediaJob>
        rows={rows}
        rowKey={(r) => r.jobId ?? [r.assetId, r.jobType].join("/")}
        selection={{
          selectedKeys: selection.selectedKeys,
          onChange: selection.setSelectedKeys,
          getCheckboxProps: (row) => {
            const reason = jobSelectionDisabledReason(row);
            return reason ? { disabled: true, title: reason } : {};
          },
        }}
        error={query.error}
        loading={query.isPending}
        onRetry={() => void query.refetch()}
        emptyText="当前筛选下没有处理任务。"
        onReset={() => void navigate({ search: { tab: "jobs" } })}
        pagination={{
          page,
          size,
          totalElements: query.data?.totalElements,
          revalidating: query.fetchStatus !== "idle",
          onChange: (nextPage, nextSize, replace) =>
            void navigate({ search: { ...search, page: nextPage, size: nextSize }, replace }),
        }}
        columns={[
          {
            header: "任务 / 资产 ID",
            cell: (r) => (
              <>
                <span className="font-mono text-xs">{r.jobId}</span>
                <Typography.Text type="secondary" className="block text-xs">
                  {r.assetId}
                </Typography.Text>
              </>
            ),
          },
          {
            header: "城市 / 类型",
            cell: (r) => (
              <>
                {r.cityCode}
                <div className="text-xs">{r.jobType}</div>
              </>
            ),
          },
          {
            header: "状态",
            cell: (r) => (
              <Tag variant="filled" color={jobStatusColor(r.status)} className="m-0!">
                {r.status ?? "未知"}
              </Tag>
            ),
          },
          { header: "尝试次数", cell: (r) => `${r.attempts} / ${r.maxAttempts}` },
          { header: "故障类别", cell: (r) => r.lastError ?? "无" },
          {
            header: "下次执行（UTC）",
            cell: (r) => (r.nextRunAt ? formatUtc(r.nextRunAt) : "未安排"),
          },
          {
            header: "保留期截止（UTC）",
            cell: (r) => (r.retentionExpiresAt ? formatUtc(r.retentionExpiresAt) : "未记录"),
          },
          {
            header: "销毁时间（UTC）",
            cell: (r) => (r.purgedAt ? formatUtc(r.purgedAt) : "未销毁"),
          },
          { header: "操作", cell: (r) => <JobRetry job={r} /> },
        ]}
      />
    </div>
  );
}
