import {
  Bell,
  BookOpen,
  CalendarRange,
  ChartColumnIncreasing,
  CircleHelp,
  ClipboardCheck,
  FileLock2,
  Files,
  FolderOpen,
  Gavel,
  History,
  LayoutDashboard,
  Link2,
  ListChecks,
  MapPinned,
  Medal,
  Newspaper,
  Pin,
  Server,
  ShieldCheck,
  Tags,
  TicketCheck,
  Users,
} from "lucide-react";

const reviewItems = [
  { to: "/review/listings", label: "档案审核", icon: ShieldCheck },
  { to: "/review/reports", label: "报告审核", icon: ClipboardCheck },
] as const;
const adminItems = [
  { to: "/admin/regions", label: "地区站点", icon: MapPinned },
  { to: "/admin/listings", label: "车库档案", icon: Files },
  { to: "/admin/tags", label: "标签字典", icon: Tags },
  { to: "/admin/collections", label: "专区管理", icon: FolderOpen },
  { to: "/admin/reports", label: "全站报告置顶", icon: Pin },
] as const;

const contentItems = [
  { to: "/admin/content/notices", label: "通知条", icon: Bell },
  { to: "/admin/content/announcements", label: "公告管理", icon: Newspaper },
  { to: "/admin/content/entertainments", label: "娱乐文章", icon: BookOpen },
  { to: "/admin/content/faqs", label: "FAQ 管理", icon: CircleHelp },
] as const;
const governanceItems = [
  { to: "/admin/users", label: "会员治理", icon: Users },
  { to: "/admin/referrals", label: "邀请台账", icon: Link2 },
  { to: "/admin/incentives/activities", label: "限时活动", icon: CalendarRange },
  { to: "/admin/incentives/tasks", label: "任务规则", icon: ListChecks },
  { to: "/admin/incentives/badges", label: "徽章配置", icon: Medal },
  { to: "/admin/incentives/rankings", label: "发言日榜", icon: ChartColumnIncreasing },
] as const;

const overview = [{ to: "/admin/dashboard", label: "工作台总览", icon: LayoutDashboard }] as const;
const auctions = [
  { to: "/admin/auctions", label: "竞拍场次", icon: Gavel },
  { to: "/admin/auctions/qualifications", label: "中标资格台账", icon: TicketCheck },
] as const;
const operations = [
  { to: "/admin/ops/media", label: "私有凭证运维", icon: FileLock2 },
  { to: "/admin/ops/events", label: "事件投递运维", icon: Server },
  { to: "/admin/audit-logs", label: "操作审计", icon: History },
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
