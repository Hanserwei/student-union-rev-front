import { formatLocal } from "@student-union/domain";
import { Card, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { reportEvents } from "../api/reports";
import { statusLabel } from "./status-label";

export function ReportTimeline({ city, id }: { city: string; id: string }): ReactElement {
  const events = useQuery(reportEvents(city, id));
  return (
    <Card className="grid gap-3">
      <h2 className="font-semibold">审核历史</h2>
      {events.isError ? (
        <ProblemNotice error={events.error} onRetry={() => void events.refetch()} />
      ) : !events.data ? (
        <Skeleton className="h-12" />
      ) : events.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">暂无审核记录</p>
      ) : (
        <ol className="grid gap-3 border-l border-border pl-4">
          {events.data
            .toSorted((a, b) => Date.parse(a.occurredAt ?? "") - Date.parse(b.occurredAt ?? ""))
            .map((event) => (
              <li className="grid gap-1 text-sm" key={event.eventId ?? event.occurredAt}>
                <strong>
                  {statusLabel(
                    { APPROVE: "批准通过", REJECT: "驳回", REVOKE_COMPLIANCE: "撤销合规核验" },
                    event.decision,
                  )}
                </strong>
                <p className="text-xs text-muted-foreground">
                  {event.occurredAt && (
                    <time dateTime={event.occurredAt}>{formatLocal(event.occurredAt)}</time>
                  )}{" "}
                  · 审核员 {event.reviewerUserId ?? "—"}
                </p>
                {event.decision === "APPROVE" && (
                  <p>
                    凭证核验{event.evidenceVerified ? "通过" : "未确认"} · 实拍奖励
                    {event.authorizedMediaBonus ? "已授权" : "未授权"}
                  </p>
                )}
                {event.reason && <p className="wrap-anywhere">{event.reason}</p>}
              </li>
            ))}
        </ol>
      )}
    </Card>
  );
}
