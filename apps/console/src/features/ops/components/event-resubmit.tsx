import { useQueryClient } from "@tanstack/react-query";
import { Typography } from "antd";
import type { ReactElement } from "react";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { type EventRecord, eventKey, resubmitEvent } from "../api/events";
import { refreshOperations } from "../api/invalidate";

function resubmitIssue(row: EventRecord): string | undefined {
  if (!row.id) return "缺少投递 ID";
  switch (row.status) {
    case "FAILED":
    case "PUBLISHED":
      return undefined;
    case "PROCESSING":
      return "监听器正在处理";
    case "RESUBMITTED":
      return "已提交重投";
    default:
      return "当前状态无法重投";
  }
}

export function EventResubmit({ row }: { row: EventRecord }): ReactElement {
  const cache = useQueryClient();
  const issue = resubmitIssue(row);

  return (
    <div className="grid justify-items-start gap-1">
      <ReasonDialog
        conflictMessage="此事件当前无法重投，请核对投递状态和失败原因。"
        title="重投事件"
        disabled={Boolean(issue)}
        description={`将向监听器重新投递 ${row.eventType ?? "此事件"}。`}
        onRefresh={() => void refreshOperations(cache, eventKey)}
        onConfirm={async (reason) => {
          if (!row.id || issue) throw new Error(issue ?? "缺少投递 ID");
          await resubmitEvent(row.id, reason);
          await refreshOperations(cache, eventKey);
        }}
      />
      {issue && (
        <Typography.Text type="secondary" className="text-xs">
          {issue}
        </Typography.Text>
      )}
    </div>
  );
}
