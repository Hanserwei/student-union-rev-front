import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Col, Row, Typography } from "antd";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { auctionStatsOptions } from "../../auctions";
import { contentStatsOptions } from "../../content";
import { listingStatsOptions } from "../../listings";
import { eventStatsOptions, mediaStatsOptions } from "../../ops";
import { regionStatsOptions } from "../../regions";
import { userStatsOptions } from "../../users";
import { incentiveStatsOptions } from "../api/stats";
import { StatCard } from "./stat-card";

const route = getRouteApi("/admin/dashboard");

export function DashboardPage(): ReactElement {
  const { cityCode } = route.useSearch();
  const navigate = route.useNavigate();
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
            城市筛选适用于车库、内容和私有凭证统计
          </Typography.Text>
        </div>
        <div className="w-full sm:w-44">
          <CatalogCityField
            filter
            value={cityCode}
            onChange={(nextCityCode) => void navigate({ search: { cityCode: nextCityCode } })}
          />
        </div>
      </header>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            title="地区站点"
            to="/admin/regions"
            query={regions}
            metrics={(s) => [
              { label: "启用城市", value: s.enabledCities },
              { label: "城市总数", value: s.totalCities },
              { label: "启用行政区", value: s.enabledDistricts },
              { label: "行政区总数", value: s.totalDistricts },
            ]}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            title="车库档案"
            to="/admin/listings"
            query={listings}
            cityCode={cityCode}
            metrics={(s) => [
              { label: "档案总数", value: s.totalListings },
              { label: "待核验", value: s.pendingComplianceListings },
              { label: "已发布", value: s.publishedListings },
              { label: "草稿", value: s.draftListings },
              { label: "营业中", value: s.openAvailabilityListings },
              { label: "已撤销核验", value: s.revokedListings },
              { label: "已下架", value: s.unpublishedListings },
              { label: "已发布专区", value: s.publishedCollections },
            ]}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            title="CMS 内容"
            to="/admin/content/announcements"
            query={content}
            cityCode={cityCode}
            metrics={(s) => [
              { label: "生效通知", value: s.activeNotices },
              { label: "公告草稿", value: s.draftAnnouncements },
              { label: "已发布公告", value: s.publishedAnnouncements },
              { label: "已发布娱乐文章", value: s.publishedEntertainments },
              { label: "已发布FAQ", value: s.publishedFaqs },
            ]}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            title="会员与邀请"
            to="/admin/users"
            query={users}
            metrics={(s) => [
              { label: "会员总数", value: s.totalUsers },
              { label: "近24小时新增", value: s.newUsersLast24h },
              { label: "活跃会员", value: s.activeUsers },
              { label: "已停用", value: s.suspendedUsers },
              { label: "已绑定Telegram", value: s.telegramBoundUsers },
              { label: "待生效邀请", value: s.pendingReferrals },
              { label: "有效邀请", value: s.qualifiedReferrals },
              { label: "审核员", value: s.reviewerCount },
              { label: "管理员", value: s.adminCount },
            ]}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            title="激励与日榜"
            to="/admin/incentives/rankings"
            query={incentives}
            metrics={(s) => [
              {
                label: "待结算发言日",
                value: s.unsettledSpeechDays,
                warning: s.unsettledSpeechDays > 0,
              },
              { label: "最近结算日（UTC）", value: s.latestSettledSpeechDate ?? "尚无结算" },
              { label: "账户数", value: s.totalAccounts },
              { label: "可用积分", value: s.totalAvailablePoints },
              { label: "冻结积分", value: s.totalFrozenPoints },
              { label: "进行中活动", value: s.activeActivities },
              { label: "已启用任务", value: s.enabledTasks },
            ]}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            title="竞拍与持仓"
            to="/admin/auctions"
            query={auctions}
            metrics={(s) => [
              {
                label: "到期待交割",
                value: s.duePendingSettlementCount,
                warning: s.duePendingSettlementCount > 0,
              },
              { label: "当前冻结总积分", value: s.totalHeldPoints },
              { label: "进行中", value: s.activeOpenCount },
              { label: "待上架", value: s.scheduledCount },
              { label: "已交割", value: s.settledCount },
              { label: "已取消", value: s.cancelledCount },
            ]}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            title="私有凭证运维"
            to="/admin/ops/media"
            query={media}
            cityCode={cityCode}
            metrics={(s) => [
              { label: "失败任务", value: s.failedJobCount, warning: s.failedJobCount > 0 },
              {
                label: "到期待销毁",
                value: s.expiredPendingPurgeCount,
                warning: s.expiredPendingPurgeCount > 0,
              },
              {
                label: "孤立待销毁",
                value: s.orphanPendingPurgeCount,
                warning: s.orphanPendingPurgeCount > 0,
              },
              {
                label: "近24小时拒绝访问",
                value: s.deniedAccessLast24hCount,
                warning: s.deniedAccessLast24hCount > 0,
              },
              { label: "等待处理", value: s.pendingJobCount },
              { label: "处理中", value: s.processingJobCount },
            ]}
          />
        </Col>
        <Col xs={24} md={12} xl={8} xxl={6}>
          <StatCard
            title="Modulith 事件健康"
            to="/admin/ops/events"
            query={events}
            metrics={(s) => [
              { label: "投递失败", value: s.failedCount, warning: s.failedCount > 0 },
              {
                label: "停滞超5分钟",
                value: s.stalePublishedCount,
                warning: s.stalePublishedCount > 0,
              },
              { label: "近24小时完成", value: s.completedLast24hCount },
              { label: "未完成", value: s.incompleteCount },
              { label: "处理中", value: s.processingCount },
            ]}
          />
        </Col>
      </Row>
    </div>
  );
}
