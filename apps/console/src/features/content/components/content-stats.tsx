import { ReloadOutlined } from "@ant-design/icons";
import type { components } from "@student-union/api-client";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Col, Row, Statistic } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { contentStatsOptions } from "../api/queries";

const labels = {
  activeNotices: "生效通知",
  draftAnnouncements: "草稿公告",
  publishedAnnouncements: "已发布公告",
  publishedEntertainments: "已发布娱乐",
  publishedFaqs: "已发布 FAQ",
} satisfies Record<keyof components["schemas"]["AdminContentStats"], string>;

export function ContentStats({ cityCode }: { cityCode: string }): ReactElement {
  const stats = useQuery(contentStatsOptions(cityCode));
  return (
    <section aria-label="内容统计">
      <Card
        size="small"
        title={`内容统计 · ${cityCode || "全站"}`}
        extra={
          <Button
            size="small"
            type="text"
            autoInsertSpace={false}
            icon={<ReloadOutlined aria-hidden="true" />}
            disabled={stats.isFetching}
            onClick={() => void stats.refetch()}
          >
            刷新统计
          </Button>
        }
      >
        {stats.isError ? (
          <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />
        ) : (
          <Row gutter={[12, 12]}>
            {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
              <Col key={key} xs={12} sm={8} md={{ flex: "20%" }}>
                <Statistic
                  title={labels[key]}
                  value={stats.data?.[key] ?? 0}
                  loading={stats.isPending}
                  classNames={{ content: "tabular-nums" }}
                />
              </Col>
            ))}
          </Row>
        )}
      </Card>
    </section>
  );
}
