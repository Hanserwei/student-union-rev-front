import { Card, Col, Row, Statistic } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";

interface StatsProps {
  metrics: readonly (readonly [string, number | undefined])[];
  error: unknown;
  onRetry: () => void;
}

export function QueueStats({ metrics, error, onRetry }: StatsProps): ReactElement {
  if (error) return <ProblemNotice error={error} onRetry={onRetry} />;
  const lgSpan = metrics.length <= 3 ? 8 : 6;
  return (
    <Row gutter={[12, 12]}>
      {metrics.map(([label, count]) => (
        <Col key={label} xs={12} lg={lgSpan}>
          <Card size="small">
            <Statistic
              title={label}
              value={count ?? 0}
              loading={count === undefined}
              classNames={{ content: "tabular-nums" }}
            />
          </Card>
        </Col>
      ))}
    </Row>
  );
}
