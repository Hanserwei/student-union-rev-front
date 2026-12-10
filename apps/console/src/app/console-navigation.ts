import {
  AccountBookOutlined,
  AuditOutlined,
  BarChartOutlined,
  BellOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  CloudServerOutlined,
  DashboardOutlined,
  EnvironmentOutlined,
  FileProtectOutlined,
  FolderOpenOutlined,
  HistoryOutlined,
  LinkOutlined,
  NotificationOutlined,
  ProfileOutlined,
  PushpinOutlined,
  QuestionCircleOutlined,
  SafetyCertificateOutlined,
  SolutionOutlined,
  SwapOutlined,
  TagsOutlined,
  TeamOutlined,
  TrophyOutlined,
} from "@ant-design/icons";

const reviewItems = [
  { to: "/review/listings", label: "档案审核", icon: SafetyCertificateOutlined },
  { to: "/review/reports", label: "报告审核", icon: AuditOutlined },
] as const;

const adminItems = [
  { to: "/admin/regions", label: "地区站点", icon: EnvironmentOutlined },
  { to: "/admin/listings", label: "车库档案", icon: ProfileOutlined },
  { to: "/admin/tags", label: "标签字典", icon: TagsOutlined },
  { to: "/admin/collections", label: "专区管理", icon: FolderOpenOutlined },
  { to: "/admin/reports", label: "全站报告置顶", icon: PushpinOutlined },
] as const;

const contentItems = [
  { to: "/admin/content/notices", label: "通知条", icon: BellOutlined },
  { to: "/admin/content/announcements", label: "公告管理", icon: NotificationOutlined },
  { to: "/admin/content/entertainments", label: "娱乐文章", icon: BookOutlined },
  { to: "/admin/content/faqs", label: "FAQ 管理", icon: QuestionCircleOutlined },
] as const;

const governanceItems = [
  { to: "/admin/users", label: "会员治理", icon: TeamOutlined },
  { to: "/admin/referrals", label: "邀请台账", icon: LinkOutlined },
  { to: "/admin/incentives/activities", label: "限时活动", icon: CalendarOutlined },
  { to: "/admin/incentives/tasks", label: "任务规则", icon: CheckSquareOutlined },
  { to: "/admin/incentives/badges", label: "徽章配置", icon: TrophyOutlined },
  { to: "/admin/incentives/rankings", label: "发言日榜", icon: BarChartOutlined },
] as const;

const overview = [
  { to: "/admin/dashboard", label: "工作台总览", icon: DashboardOutlined },
] as const;

const auctions = [
  { to: "/admin/auctions", label: "竞拍场次", icon: AccountBookOutlined },
  { to: "/admin/auctions/qualifications", label: "中标资格台账", icon: SolutionOutlined },
] as const;

const operations = [
  { to: "/admin/ops/media", label: "私有凭证运维", icon: FileProtectOutlined },
  { to: "/admin/ops/events", label: "事件投递运维", icon: CloudServerOutlined },
  { to: "/admin/ops/transfers", label: "导入导出任务", icon: SwapOutlined },
  { to: "/admin/audit-logs", label: "操作审计", icon: HistoryOutlined },
] as const;

export const reviewGroup = { title: "审核工作台", items: reviewItems };

export const adminGroups = [
  { title: "", items: overview },
  reviewGroup,
  { title: "运营管理", items: adminItems },
  { title: "内容管理", items: contentItems },
  { title: "会员与激励", items: governanceItems },
  { title: "竞拍管理", items: auctions },
  { title: "系统与运维", items: operations },
];

export type ConsoleNavGroup = (typeof adminGroups)[number];
export type ConsoleNavItem = ConsoleNavGroup["items"][number];
