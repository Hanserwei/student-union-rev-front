import { useQuery } from "@tanstack/react-query";
import { Card, Col, Row, Statistic } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { auctionStatsOptions } from "../api/queries";

export function AuctionStats(): ReactElement {
  const query = useQuery(auctionStatsOptions);
  if (query.isError)
    return <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />;
  const stats = query.data;
  const items = [
    ["到期待交割", stats?.duePendingSettlementCount],
    ["冻结总积分", stats?.totalHeldPoints],
    ["待上架", stats?.scheduledCount],
    ["开放竞拍", stats?.activeOpenCount],
    ["已交割", stats?.settledCount],
    ["已取消", stats?.cancelledCount],
  ] as const;

  return (
    <Row gutter={[12, 12]}>
      {items.map(([label, count]) => (
        <Col key={label} xs={12} sm={8} xl={4}>
          <Card size="small">
            <Statistic
              title={label}
              value={count ?? "未提供"}
              loading={query.isPending}
              formatter={(raw) => String(raw)}
              classNames={{ content: "tabular-nums wrap-anywhere" }}
              {...(label === "到期待交割" && count
                ? { styles: { content: { color: "var(--ant-color-warning)" } } }
                : {})}
            />
          </Card>
        </Col>
      ))}
    </Row>
  );
}
