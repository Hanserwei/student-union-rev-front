import type { QueryStatus } from "@tanstack/react-query";
import type { ReactElement } from "react";

const labels = { success: "已连通", pending: "检测中", error: "连接失败" } as const;

export function ProbeStatus({ status }: { status: QueryStatus }): ReactElement {
  return (
    <span role="status" className="probe-status" data-status={status}>
      <i aria-hidden="true" />
      {labels[status]}
    </span>
  );
}
