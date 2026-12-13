import { Space, Tag, Typography } from "antd";
import type { ReactElement } from "react";
import {
  isBundlePreview,
  TRANSFER_DIRECTION_LABELS,
  TRANSFER_FORMAT_LABELS,
  type TransferJob,
  transferDatasetLabel,
} from "../schemas/transfer";

export function TransferDatasetSummary({ job }: { job: TransferJob }): ReactElement {
  return (
    <Space orientation="vertical" size={4}>
      <Space size={4} wrap>
        <Tag variant="filled" color={job.direction === "IMPORT" ? "purple" : "blue"}>
          {isBundlePreview(job)
            ? "仅预检"
            : job.direction
              ? TRANSFER_DIRECTION_LABELS[job.direction]
              : "未知方向"}
        </Tag>
        <Tag variant="outlined">{job.format ? TRANSFER_FORMAT_LABELS[job.format] : "未知格式"}</Tag>
      </Space>
      <div className="font-medium">{transferDatasetLabel(job.dataset)}</div>
      {job.dataset && (
        <Typography.Text type="secondary" className="font-mono text-xs">
          {job.dataset}
        </Typography.Text>
      )}
    </Space>
  );
}
