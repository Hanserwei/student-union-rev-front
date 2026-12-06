import type { components } from "@student-union/api-client";
import type { DisplayTotals } from "../../../lib/exact-totals";
import type { CardVisualization, StatMetric } from "./chart-spec";

type Schemas = components["schemas"];
type ExactIncentiveStats = DisplayTotals<
  Schemas["AdminIncentiveStats"],
  "totalAvailablePoints" | "totalFrozenPoints"
>;
type ExactAuctionStats = DisplayTotals<Schemas["AdminAuctionStats"], "totalHeldPoints">;

export function regionMetrics(s: Schemas["AdminRegionStats"]): StatMetric[] {
  return [
    { label: "启用城市", value: s.enabledCities },
    { label: "城市总数", value: s.totalCities },
    { label: "启用行政区", value: s.enabledDistricts },
    { label: "行政区总数", value: s.totalDistricts },
  ];
}

export function regionVisualization(s: Schemas["AdminRegionStats"]): CardVisualization {
  const disabledCities = Math.max(0, s.totalCities - s.enabledCities);
  const disabledDistricts = Math.max(0, s.totalDistricts - s.enabledDistricts);
  return {
    summary: [
      { label: "启用城市", value: `${s.enabledCities} / ${s.totalCities}` },
      { label: "启用行政区", value: `${s.enabledDistricts} / ${s.totalDistricts}` },
    ],
    chart: {
      kind: "stacked-column",
      emptyText: "暂无地区站点数据",
      items: [
        { category: "城市", series: "已启用", value: s.enabledCities, tone: "primary" },
        { category: "城市", series: "未启用", value: disabledCities, tone: "muted" },
        { category: "行政区", series: "已启用", value: s.enabledDistricts, tone: "primary" },
        { category: "行政区", series: "未启用", value: disabledDistricts, tone: "muted" },
      ],
    },
  };
}

export function listingMetrics(s: Schemas["AdminListingStats"]): StatMetric[] {
  return [
    { label: "档案总数", value: s.totalListings },
    { label: "待核验", value: s.pendingComplianceListings },
    { label: "已发布", value: s.publishedListings },
    { label: "草稿", value: s.draftListings },
    { label: "营业中", value: s.openAvailabilityListings },
    { label: "已撤销核验", value: s.revokedListings },
    { label: "已下架", value: s.unpublishedListings },
    { label: "已发布专区", value: s.publishedCollections },
  ];
}

export function listingVisualization(s: Schemas["AdminListingStats"]): CardVisualization {
  return {
    summary: [
      { label: "档案总数", value: s.totalListings },
      {
        label: "待核验",
        value: s.pendingComplianceListings,
        warning: s.pendingComplianceListings > 0,
      },
      { label: "营业中", value: s.openAvailabilityListings },
    ],
    chart: {
      kind: "donut",
      centerLabel: "档案总数",
      centerValue: s.totalListings,
      emptyText: "暂无档案发布状态数据",
      // 发布状态互斥。核验状态与之独立，同一档案可以同时是草稿和待核验。
      items: [
        { label: "已发布", value: s.publishedListings, tone: "success" },
        { label: "草稿", value: s.draftListings, tone: "primary" },
        { label: "已下架", value: s.unpublishedListings, tone: "muted" },
      ],
    },
  };
}

export function contentMetrics(s: Schemas["AdminContentStats"]): StatMetric[] {
  return [
    { label: "生效通知", value: s.activeNotices },
    { label: "公告草稿", value: s.draftAnnouncements },
    { label: "已发布公告", value: s.publishedAnnouncements },
    { label: "已发布娱乐文章", value: s.publishedEntertainments },
    { label: "已发布FAQ", value: s.publishedFaqs },
  ];
}

export function contentVisualization(s: Schemas["AdminContentStats"]): CardVisualization {
  const publishedTotal = s.publishedAnnouncements + s.publishedEntertainments + s.publishedFaqs;
  return {
    summary: [
      { label: "生效通知", value: s.activeNotices },
      { label: "公告草稿", value: s.draftAnnouncements },
      { label: "已发布内容", value: publishedTotal },
    ],
    chart: {
      kind: "bar",
      emptyText: "暂无 CMS 内容数据",
      items: [
        { label: "已发布公告", value: s.publishedAnnouncements, tone: "primary" },
        { label: "已发布娱乐", value: s.publishedEntertainments, tone: "info" },
        { label: "已发布FAQ", value: s.publishedFaqs, tone: "success" },
        { label: "公告草稿", value: s.draftAnnouncements, tone: "warning" },
        { label: "生效通知", value: s.activeNotices, tone: "muted" },
      ],
    },
  };
}

export function userMetrics(s: Schemas["AdminUserStats"]): StatMetric[] {
  return [
    { label: "会员总数", value: s.totalUsers },
    { label: "近24小时新增", value: s.newUsersLast24h },
    { label: "活跃会员", value: s.activeUsers },
    { label: "已停用", value: s.suspendedUsers },
    { label: "已绑定Telegram", value: s.telegramBoundUsers },
    { label: "待生效邀请", value: s.pendingReferrals },
    { label: "有效邀请", value: s.qualifiedReferrals },
    { label: "审核员", value: s.reviewerCount },
    { label: "管理员", value: s.adminCount },
  ];
}

export function userVisualization(s: Schemas["AdminUserStats"]): CardVisualization {
  return {
    summary: [
      { label: "会员总数", value: s.totalUsers },
      { label: "近24小时新增", value: s.newUsersLast24h },
      { label: "活跃会员", value: s.activeUsers },
    ],
    chart: {
      kind: "bar",
      emptyText: "暂无会员分布数据",
      items: [
        { label: "活跃会员", value: s.activeUsers, tone: "primary" },
        { label: "绑定TG", value: s.telegramBoundUsers, tone: "info" },
        { label: "有效邀请", value: s.qualifiedReferrals, tone: "success" },
        { label: "待生效邀请", value: s.pendingReferrals, tone: "warning" },
        { label: "已停用", value: s.suspendedUsers, tone: "error" },
      ],
    },
  };
}

export function incentiveMetrics(s: ExactIncentiveStats): StatMetric[] {
  return [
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
  ];
}

export function incentiveVisualization(s: ExactIncentiveStats): CardVisualization {
  const available = s.totalAvailablePoints;
  const frozen = s.totalFrozenPoints;
  const totalPoints =
    available != null && frozen != null ? (BigInt(available) + BigInt(frozen)).toString() : null;
  return {
    summary: [
      {
        label: "待结算发言日",
        value: s.unsettledSpeechDays,
        warning: s.unsettledSpeechDays > 0,
      },
      { label: "最近结算(UTC)", value: s.latestSettledSpeechDate ?? "尚无结算" },
      { label: "账户数", value: s.totalAccounts },
    ],
    chart: {
      kind: "donut",
      centerLabel: "积分总量",
      centerValue: totalPoints,
      emptyText: "暂无积分分布数据",
      items: [
        ...(available != null
          ? [{ label: "可用积分", value: available, tone: "primary" as const }]
          : []),
        ...(frozen != null ? [{ label: "冻结积分", value: frozen, tone: "warning" as const }] : []),
      ],
    },
  };
}

export function auctionMetrics(s: ExactAuctionStats): StatMetric[] {
  return [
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
  ];
}

export function auctionVisualization(s: ExactAuctionStats): CardVisualization {
  const totalSessions =
    s.activeOpenCount +
    s.scheduledCount +
    s.duePendingSettlementCount +
    s.settledCount +
    s.cancelledCount;
  return {
    summary: [
      {
        label: "到期待交割",
        value: s.duePendingSettlementCount,
        warning: s.duePendingSettlementCount > 0,
      },
      { label: "当前冻结总积分", value: s.totalHeldPoints },
    ],
    chart: {
      kind: "donut",
      centerLabel: "场次总计",
      centerValue: totalSessions,
      emptyText: "暂无竞拍场次分布",
      items: [
        { label: "进行中", value: s.activeOpenCount, tone: "primary" },
        { label: "待上架", value: s.scheduledCount, tone: "info" },
        { label: "待交割", value: s.duePendingSettlementCount, tone: "warning" },
        { label: "已交割", value: s.settledCount, tone: "success" },
        { label: "已取消", value: s.cancelledCount, tone: "muted" },
      ],
    },
  };
}

export function mediaMetrics(s: Schemas["MediaOpsStats"]): StatMetric[] {
  return [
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
  ];
}

export function mediaVisualization(s: Schemas["MediaOpsStats"]): CardVisualization {
  return {
    summary: [
      { label: "失败任务", value: s.failedJobCount, warning: s.failedJobCount > 0 },
      {
        label: "到期待销毁",
        value: s.expiredPendingPurgeCount,
        warning: s.expiredPendingPurgeCount > 0,
      },
      { label: "等待处理", value: s.pendingJobCount },
    ],
    chart: {
      kind: "bar",
      emptyText: "暂无私有凭证运维任务",
      items: [
        { label: "失败任务", value: s.failedJobCount, tone: "error" },
        { label: "到期销毁", value: s.expiredPendingPurgeCount, tone: "warning" },
        { label: "孤立销毁", value: s.orphanPendingPurgeCount, tone: "warning" },
        { label: "拒绝访问", value: s.deniedAccessLast24hCount, tone: "error" },
        { label: "等待处理", value: s.pendingJobCount, tone: "primary" },
        { label: "处理中", value: s.processingJobCount, tone: "success" },
      ],
    },
  };
}

export function eventMetrics(s: Schemas["PublicationStats"]): StatMetric[] {
  return [
    { label: "投递失败", value: s.failedCount, warning: s.failedCount > 0 },
    {
      label: "停滞超5分钟",
      value: s.stalePublishedCount,
      warning: s.stalePublishedCount > 0,
    },
    { label: "近24小时完成", value: s.completedLast24hCount },
    { label: "未完成", value: s.incompleteCount },
    { label: "处理中", value: s.processingCount },
  ];
}

export function eventVisualization(s: Schemas["PublicationStats"]): CardVisualization {
  return {
    summary: [
      { label: "近24小时完成", value: s.completedLast24hCount },
      { label: "投递失败", value: s.failedCount, warning: s.failedCount > 0 },
      {
        label: "停滞超5分钟",
        value: s.stalePublishedCount,
        warning: s.stalePublishedCount > 0,
      },
    ],
    chart: {
      kind: "bar",
      emptyText: "暂无事件投递统计",
      items: [
        { label: "近24h完成", value: s.completedLast24hCount, tone: "success" },
        { label: "处理中", value: s.processingCount, tone: "primary" },
        { label: "未完成", value: s.incompleteCount, tone: "info" },
        { label: "停滞>5分", value: s.stalePublishedCount, tone: "warning" },
        { label: "投递失败", value: s.failedCount, tone: "error" },
      ],
    },
  };
}
