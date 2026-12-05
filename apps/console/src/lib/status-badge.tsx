import { Tag, type TagProps, Typography } from "antd";
import type { ReactElement } from "react";

const tones: Readonly<Record<string, TagProps["color"]>> = {
  ACTIVE: "success",
  APPROVED: "success",
  OPEN: "success",
  PUBLISHED: "success",
  SETTLED: "success",
  VERIFIED: "success",
  PENDING: "warning",
  PENDING_REVIEW: "warning",
  SCHEDULED: "processing",
  REJECTED: "error",
  REVOKED: "error",
  CANCELLED: "default",
  RESTING: "warning",
};

export function StatusBadge({
  value,
  labels,
}: {
  value: string | undefined;
  labels: Readonly<Record<string, string>>;
}): ReactElement {
  return value ? (
    <Tag variant="filled" color={tones[value] ?? "default"}>
      {labels[value] ?? value}
    </Tag>
  ) : (
    <Typography.Text type="secondary">—</Typography.Text>
  );
}
