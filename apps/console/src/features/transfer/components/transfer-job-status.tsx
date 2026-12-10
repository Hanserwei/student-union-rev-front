import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  StopOutlined,
  SyncOutlined,
} from "@ant-design/icons";
import { Tag } from "antd";
import type { ReactElement } from "react";
import { TRANSFER_STATUS_META, type TransferStatus } from "../schemas/transfer";

function statusIcon(status?: TransferStatus): ReactElement | undefined {
  switch (status) {
    case "PENDING":
      return <ClockCircleOutlined aria-hidden="true" />;
    case "RUNNING":
      return <SyncOutlined spin aria-hidden="true" />;
    case "SUCCEEDED":
      return <CheckCircleOutlined aria-hidden="true" />;
    case "FAILED":
      return <CloseCircleOutlined aria-hidden="true" />;
    case "CANCELLED":
      return <StopOutlined aria-hidden="true" />;
    default:
      return undefined;
  }
}

export function TransferStatusTag({
  status,
}: {
  status?: TransferStatus | undefined;
}): ReactElement {
  const meta = status ? TRANSFER_STATUS_META[status] : undefined;
  return (
    <Tag variant="filled" color={meta?.color ?? "default"} icon={statusIcon(status)}>
      {meta?.label ?? status ?? "未知"}
    </Tag>
  );
}
