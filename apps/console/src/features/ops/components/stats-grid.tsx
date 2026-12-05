import { Card, Col, Row, Statistic } from "antd";
import type { ReactElement } from "react";

interface Metric {
  label: string;
  value: number;
  highlight?: boolean;
}

export function StatsGrid({
  metrics,
  loading = false,
}: {
  metrics: readonly Metric[];
  loading?: boolean;
}): ReactElement {
  return (
    <Row gutter={[12, 12]}>
      {metrics.map(({ label, value, highlight }) => (
        <Col key={label} xs={12} md={8} xl={4}>
          <Card size="small">
            <Statistic
              title={label}
              value={value}
              loading={loading}
              formatter={(raw) => String(raw)}
              classNames={{ content: "tabular-nums" }}
              {...(highlight && value > 0
                ? { styles: { content: { color: "var(--ant-color-error)" } } }
                : {})}
            />
          </Card>
        </Col>
      ))}
    </Row>
  );
}
