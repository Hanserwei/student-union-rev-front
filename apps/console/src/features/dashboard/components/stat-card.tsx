import { ExportOutlined, ReloadOutlined } from "@ant-design/icons";
import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  theme as antdTheme,
  Button,
  Card,
  Col,
  Row,
  Skeleton,
  Statistic,
  Tooltip,
  Typography,
} from "antd";
import { type ReactElement, useId } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";

interface Metric {
  label: string;
  value: number | string | null | undefined;
  warning?: boolean;
}

interface StatCardProps<T> {
  title: string;
  to:
    | "/admin/regions"
    | "/admin/listings"
    | "/admin/content/announcements"
    | "/admin/users"
    | "/admin/incentives/rankings"
    | "/admin/auctions"
    | "/admin/ops/media"
    | "/admin/ops/events";
  cityCode?: string;
  query: UseQueryResult<T>;
  metrics: (data: NonNullable<T>) => Metric[];
}

export function StatCard<T>({
  title,
  to,
  cityCode,
  query,
  metrics,
}: StatCardProps<T>): ReactElement {
  const { token } = antdTheme.useToken();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="h-full min-w-0">
      <Card
        size="small"
        className="h-full"
        title={
          <h2 id={titleId} className="m-0 text-sm font-semibold">
            <Link
              to={to}
              search={cityCode ? { cityCode } : {}}
              className="group inline-flex items-center gap-1.5 text-inherit hover:text-[var(--ant-color-primary)]"
            >
              {title}
              <ExportOutlined
                aria-hidden="true"
                className="text-xs opacity-60 transition-opacity group-hover:opacity-100"
              />
            </Link>
          </h2>
        }
        extra={
          <Tooltip title={`刷新${title}`}>
            <Button
              type="text"
              size="small"
              aria-label={`刷新${title}`}
              loading={query.isFetching}
              icon={<ReloadOutlined aria-hidden="true" />}
              onClick={() => void query.refetch()}
            />
          </Tooltip>
        }
      >
        {query.isError ? (
          <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />
        ) : query.isPending ? (
          <Skeleton active paragraph={{ rows: 3 }} />
        ) : query.data == null ? (
          <Typography.Text type="secondary">暂无统计数据</Typography.Text>
        ) : (
          <Row gutter={[12, 12]}>
            {metrics(query.data).map(({ label, value, warning }, index) => (
              <Col span={12} key={label}>
                <div
                  className={index < 2 ? "rounded-md px-2.5 py-2" : "px-2.5 py-0.5"}
                  style={index < 2 ? { background: token.colorFillAlter } : undefined}
                >
                  <Statistic
                    title={label}
                    value={value ?? "未提供"}
                    classNames={{ content: "tabular-nums wrap-anywhere" }}
                    styles={{
                      title: { fontSize: 12, marginBottom: 4 },
                      content: {
                        fontSize: index < 2 ? 20 : 14,
                        fontWeight: index < 2 ? 600 : 500,
                        ...(warning ? { color: token.colorWarningText } : {}),
                      },
                    }}
                  />
                </div>
              </Col>
            ))}
          </Row>
        )}
      </Card>
    </section>
  );
}
