import { ExportOutlined, ReloadOutlined } from "@ant-design/icons";
import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  theme as antdTheme,
  Button,
  Card,
  Col,
  Row,
  Segmented,
  Skeleton,
  Statistic,
  Tooltip,
  Typography,
} from "antd";
import { lazy, type ReactElement, Suspense, useId } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import type {
  CardVisualization,
  DashboardCardId,
  DashboardViewMode,
  StatMetric,
} from "./chart-spec";
import { useDashboardView } from "./dashboard-view-store";

// 按需延迟加载 Ant Design Charts（@ant-design/plots），避免非总览路由下载图表引擎。
const DashboardChart = lazy(async () => ({
  default: (await import("./dashboard-chart")).DashboardChart,
}));

interface StatCardProps<T> {
  cardId: DashboardCardId;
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
  tourId?: string;
  query: UseQueryResult<T>;
  metrics: (data: NonNullable<T>) => StatMetric[];
  visualization: (data: NonNullable<T>) => CardVisualization;
}

const CARD_VIEW_OPTIONS = [
  { label: "图表", value: "chart" },
  { label: "数值", value: "metrics" },
] as const;

export function StatCard<T>({
  cardId,
  title,
  to,
  cityCode,
  tourId,
  query,
  metrics,
  visualization,
}: StatCardProps<T>): ReactElement {
  const { token } = antdTheme.useToken();
  const titleId = useId();
  const mode = useDashboardView((state) => state.cardModes[cardId] ?? state.defaultMode);
  const setCardMode = useDashboardView((state) => state.setCardMode);

  return (
    <section
      aria-labelledby={titleId}
      className="h-full min-w-0"
      {...(tourId ? { "data-tour": tourId } : {})}
    >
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
          <div className="flex items-center gap-1">
            <Segmented<DashboardViewMode>
              name={`dashboard-${cardId}-view`}
              size="small"
              aria-label={`${title}视图切换`}
              value={mode}
              options={[...CARD_VIEW_OPTIONS]}
              onChange={(next) => setCardMode(cardId, next)}
            />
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
          </div>
        }
      >
        {query.isError ? (
          <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />
        ) : query.isPending ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : query.data == null ? (
          <Typography.Text type="secondary">暂无统计数据</Typography.Text>
        ) : mode === "chart" ? (
          <ChartBody visualization={visualization(query.data)} token={token} />
        ) : (
          <MetricsBody items={metrics(query.data)} token={token} />
        )}
      </Card>
    </section>
  );
}

function ChartBody({
  visualization,
  token,
}: {
  visualization: CardVisualization;
  token: ReturnType<typeof antdTheme.useToken>["token"];
}): ReactElement {
  const columns = visualization.summary.length === 2 ? "grid-cols-2" : "grid-cols-3";
  return (
    <div className="grid gap-3">
      <div className={`grid gap-2 ${columns}`}>
        {visualization.summary.map(({ label, value, warning }) => (
          <div
            key={label}
            className="min-w-0 rounded-md px-2.5 py-1.5"
            style={{ background: token.colorFillAlter }}
          >
            <div className="truncate text-[11px] text-[var(--ant-color-text-secondary)]">
              {label}
            </div>
            <div
              className="mt-0.5 truncate text-base font-semibold leading-tight tabular-nums"
              style={warning ? { color: token.colorWarningText } : undefined}
              title={String(value ?? "未提供")}
            >
              {value ?? "未提供"}
            </div>
          </div>
        ))}
      </div>
      <Suspense fallback={<Skeleton active paragraph={{ rows: 4 }} />}>
        <DashboardChart spec={visualization.chart} />
      </Suspense>
    </div>
  );
}

function MetricsBody({
  items,
  token,
}: {
  items: StatMetric[];
  token: ReturnType<typeof antdTheme.useToken>["token"];
}): ReactElement {
  return (
    <Row gutter={[12, 12]}>
      {items.map(({ label, value, warning }, index) => (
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
  );
}
