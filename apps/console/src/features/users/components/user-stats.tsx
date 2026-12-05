import { useQuery } from "@tanstack/react-query";
import { Card, Col, Row, Skeleton, Statistic } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { userStatsOptions } from "../api/queries";

export function UserStats(): ReactElement {
  const query = useQuery(userStatsOptions);
  if (query.isPending) {
    return (
      <Card size="small">
        <Skeleton active paragraph={{ rows: 2 }} />
      </Card>
    );
  }
  if (query.isError) {
    return <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />;
  }
  const s = query.data;
  return (
    <Row gutter={[12, 12]}>
      {(
        [
          ["总用户", s.totalUsers],
          ["活跃", s.activeUsers],
          ["停用", s.suspendedUsers],
          ["管理员", s.adminCount],
          ["审核员", s.reviewerCount],
          ["Telegram 已绑定", s.telegramBoundUsers],
          ["近 24 小时注册", s.newUsersLast24h],
          ["有效邀请", s.qualifiedReferrals],
          ["待绑定邀请", s.pendingReferrals],
        ] as const
      ).map(([label, count]) => (
        <Col key={label} xs={12} sm={8} xl={{ flex: "20%" }}>
          <Card size="small">
            <Statistic title={label} value={count} classNames={{ content: "tabular-nums" }} />
          </Card>
        </Col>
      ))}
    </Row>
  );
}
