import { useQuery } from "@tanstack/react-query";
import { Card, Col, Row, Skeleton, Statistic } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { regionStatsOptions } from "../api/regions";

export function RegionStats(): ReactElement {
  const stats = useQuery(regionStatsOptions);
  if (stats.isPending) return <Skeleton active paragraph={{ rows: 1 }} />;
  if (stats.isError)
    return <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />;
  return (
    <Row gutter={[12, 12]}>
      <Col xs={24} sm={12}>
        <Card size="small">
          <Statistic
            title="启用站点"
            value={stats.data.enabledCities}
            suffix={
              <span className="ml-1 text-base font-normal text-[var(--ant-color-text-secondary)]">
                / {stats.data.totalCities}
              </span>
            }
            classNames={{ content: "tabular-nums" }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12}>
        <Card size="small">
          <Statistic
            title="启用行政区"
            value={stats.data.enabledDistricts}
            suffix={
              <span className="ml-1 text-base font-normal text-[var(--ant-color-text-secondary)]">
                / {stats.data.totalDistricts}
              </span>
            }
            classNames={{ content: "tabular-nums" }}
          />
        </Card>
      </Col>
    </Row>
  );
}
