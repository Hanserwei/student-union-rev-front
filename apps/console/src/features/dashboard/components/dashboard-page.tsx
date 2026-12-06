import { BarChartOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Col, Form, Row, Segmented, Typography } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { auctionStatsOptions } from "../../auctions";
import { contentStatsOptions } from "../../content";
import { listingStatsOptions } from "../../listings";
import { eventStatsOptions, mediaStatsOptions } from "../../ops";
import { regionStatsOptions } from "../../regions";
import { userStatsOptions } from "../../users";
import { incentiveStatsOptions } from "../api/stats";
import type { DashboardViewMode } from "./chart-spec";
import {
  auctionMetrics,
  auctionVisualization,
  contentMetrics,
  contentVisualization,
  eventMetrics,
  eventVisualization,
  incentiveMetrics,
  incentiveVisualization,
  listingMetrics,
  listingVisualization,
  mediaMetrics,
  mediaVisualization,
  regionMetrics,
  regionVisualization,
  userMetrics,
  userVisualization,
} from "./dashboard-builders";
import { selectGlobalMode, useDashboardView } from "./dashboard-view-store";
import { StatCard } from "./stat-card";

const route = getRouteApi("/admin/dashboard");

export function DashboardPage(): ReactElement {
  const { cityCode } = route.useSearch();
  const navigate = route.useNavigate();
  const globalMode = useDashboardView(selectGlobalMode);
  const setAllMode = useDashboardView((state) => state.setAllMode);

  const regions = useQuery(regionStatsOptions);
  const listings = useQuery(listingStatsOptions(cityCode));
  const content = useQuery(contentStatsOptions(cityCode));
  const users = useQuery(userStatsOptions);
  const incentives = useQuery(incentiveStatsOptions);
  const auctions = useQuery(auctionStatsOptions);
  const media = useQuery(mediaStatsOptions(cityCode));
  const events = useQuery(eventStatsOptions);

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <Typography.Title level={3} className="m-0!">
            工作台总览
          </Typography.Title>
          <Typography.Text type="secondary" className="text-xs">
            城市筛选适用于车库、内容和私有凭证统计；各卡片支持自由切换可视化图表与明细数值
          </Typography.Text>
        </div>
        <div
          data-tour="dashboard-controls"
          className="flex w-full flex-wrap items-end gap-3 sm:w-auto"
        >
          <Form.Item layout="vertical" label="全局视图" className="mb-0!">
            <Segmented<DashboardViewMode | "mixed">
              name="dashboard-view"
              aria-label="总览视图切换"
              value={globalMode}
              onChange={(mode) => {
                if (mode !== "mixed") setAllMode(mode);
              }}
              options={[
                {
                  label: "图表视图",
                  value: "chart",
                  icon: <BarChartOutlined aria-hidden="true" />,
                },
                {
                  label: "指标视图",
                  value: "metrics",
                  icon: <UnorderedListOutlined aria-hidden="true" />,
                },
              ]}
            />
          </Form.Item>
          <div className="w-full sm:w-44">
            <CatalogCityField
              filter
              value={cityCode}
              onChange={(nextCityCode) => void navigate({ search: { cityCode: nextCityCode } })}
            />
          </div>
        </div>
      </header>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            cardId="regions"
            title="地区站点"
            to="/admin/regions"
            query={regions}
            metrics={regionMetrics}
            visualization={regionVisualization}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            cardId="listings"
            title="车库档案"
            to="/admin/listings"
            tourId="dashboard-stat-card"
            query={listings}
            cityCode={cityCode}
            metrics={listingMetrics}
            visualization={listingVisualization}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            cardId="content"
            title="CMS 内容"
            to="/admin/content/announcements"
            query={content}
            cityCode={cityCode}
            metrics={contentMetrics}
            visualization={contentVisualization}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            cardId="users"
            title="会员与邀请"
            to="/admin/users"
            query={users}
            metrics={userMetrics}
            visualization={userVisualization}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            cardId="incentives"
            title="激励与日榜"
            to="/admin/incentives/rankings"
            query={incentives}
            metrics={incentiveMetrics}
            visualization={incentiveVisualization}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            cardId="auctions"
            title="竞拍与持仓"
            to="/admin/auctions"
            query={auctions}
            metrics={auctionMetrics}
            visualization={auctionVisualization}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            cardId="media"
            title="私有凭证运维"
            to="/admin/ops/media"
            query={media}
            cityCode={cityCode}
            metrics={mediaMetrics}
            visualization={mediaVisualization}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            cardId="events"
            title="Modulith 事件健康"
            to="/admin/ops/events"
            query={events}
            metrics={eventMetrics}
            visualization={eventVisualization}
          />
        </Col>
      </Row>
    </div>
  );
}
