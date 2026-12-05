import { formatLocal } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { Card, Skeleton, Space, Tag, Timeline, Typography } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { reportEvents } from "../api/reports";
import { statusLabel } from "./status-label";

const decisionLabels = {
  APPROVE: "批准通过",
  REJECT: "驳回",
  REVOKE_COMPLIANCE: "撤销合规核验",
} as const;

const decisionColors: Readonly<Record<string, string>> = {
  APPROVE: "green",
  REJECT: "red",
  REVOKE_COMPLIANCE: "orange",
};

export function ReportTimeline({ city, id }: { city: string; id: string }): ReactElement {
  const events = useQuery(reportEvents(city, id));
  const sorted = events.data
    ? events.data.toSorted(
        (a, b) => Date.parse(a.occurredAt ?? "") - Date.parse(b.occurredAt ?? ""),
      )
    : [];

  return (
    <Card size="small" title="审核历史">
      {events.isError ? (
        <ProblemNotice error={events.error} onRetry={() => void events.refetch()} />
      ) : !events.data ? (
        <Skeleton active paragraph={{ rows: 2 }} title={false} />
      ) : sorted.length === 0 ? (
        <Typography.Text type="secondary">暂无审核记录</Typography.Text>
      ) : (
        <Timeline
          items={sorted.map((event, index) => ({
            key: event.eventId ?? event.occurredAt ?? index,
            color: (event.decision && decisionColors[event.decision]) || "blue",
            content: (
              <div className="grid gap-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{statusLabel(decisionLabels, event.decision)}</strong>
                  <Typography.Text type="secondary" className="text-xs">
                    {event.occurredAt && (
                      <time dateTime={event.occurredAt}>{formatLocal(event.occurredAt)}</time>
                    )}{" "}
                    · 审核员 {event.reviewerUserId ?? "—"}
                  </Typography.Text>
                </div>
                {event.decision === "APPROVE" && (
                  <Space wrap size={[4, 4]}>
                    <Tag variant="filled" color={event.evidenceVerified ? "success" : "default"}>
                      凭证核验{event.evidenceVerified ? "通过" : "未确认"}
                    </Tag>
                    <Tag
                      variant="filled"
                      color={event.authorizedMediaBonus ? "processing" : "default"}
                    >
                      实拍奖励{event.authorizedMediaBonus ? "已授权" : "未授权"}
                    </Tag>
                  </Space>
                )}
                {event.reason && (
                  <Typography.Paragraph className="mb-0! wrap-anywhere text-sm">
                    {event.reason}
                  </Typography.Paragraph>
                )}
              </div>
            ),
          }))}
        />
      )}
    </Card>
  );
}
