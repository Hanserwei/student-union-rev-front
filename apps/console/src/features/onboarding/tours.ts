import type { TourStepProps } from "antd";
import type { ConsoleAccount } from "../../lib/session";
import { TOUR_IDS, type TourId } from "./progress";

/** 专题或入门引导允许导航前往的静态入口路由。 */
export type ConsoleTourRoute =
  | "/admin/dashboard"
  | "/review/listings"
  | "/admin/regions"
  | "/admin/users"
  | "/admin/ops/media";

/** 单步引导配置；`targets` 省略或找不到可见元素时自动退化为居中卡片。 */
export interface TourStepConfig {
  id: string;
  title: string;
  description: string;
  targets?: readonly string[];
  placement?: TourStepProps["placement"];
}

/** 完整引导定义，按角色作用域与路由匹配规则组织。 */
export interface TourDefinition {
  id: TourId;
  label: string;
  summary: string;
  kind: "intro" | "topic";
  roleScope: "admin" | "reviewer-only" | "all";
  entryPath: ConsoleTourRoute;
  matchPath: (pathname: string) => boolean;
  steps: readonly TourStepConfig[];
}

export function isAdminAccount(account: ConsoleAccount): boolean {
  return account.roles?.includes("ADMIN") ?? false;
}

export function isReviewerOnlyAccount(account: ConsoleAccount): boolean {
  const roles = account.roles ?? [];
  return roles.includes("REVIEWER") && !roles.includes("ADMIN");
}

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export const CONSOLE_TOURS: Readonly<Record<TourId, TourDefinition>> = {
  [TOUR_IDS.adminIntro]: {
    id: TOUR_IDS.adminIntro,
    label: "管理员入门引导",
    summary: "总览看板、模块布局与冷启动顺序",
    kind: "intro",
    roleScope: "admin",
    entryPath: "/admin/dashboard",
    matchPath: (pathname) => normalizePath(pathname) === "/admin/dashboard",
    steps: [
      {
        id: "admin-welcome",
        title: "欢迎使用运营控制台",
        description:
          "这里整合了「审核工作台、运营管理、内容管理、会员与激励、竞拍管理、系统与运维」六大业务域与总览看板。首次建站请遵循冷启动顺序：地区站点 → 标签字典 → 车库档案 → 审核核验 → 发布上架。",
      },
      {
        id: "admin-sidebar",
        title: "功能导航与空间切换",
        description:
          "左侧导航按 7 大业务分组组织全部入口，点击底部按钮可随时收起或展开侧栏，为宽屏表格腾出更多操作空间；窄屏下可通过顶部菜单或快捷栏切换模块。",
        targets: ["console-sidebar", "console-mobile-nav"],
        placement: "right",
      },
      {
        id: "admin-dashboard-controls",
        title: "总览视图与城市筛选范围",
        description:
          "「全局视图」支持一键切换图表与明细指标；「城市筛选」仅作用于车库档案、CMS 内容与私有凭证运维三项统计，其余全站指标始终保持全站口径。",
        targets: ["dashboard-controls"],
        placement: "bottomRight",
      },
      {
        id: "admin-stat-card",
        title: "卡片直达与单卡控制",
        description:
          "点击卡片标题右侧外链图标，可携带当前城市筛选条件直达对应业务模块；卡片右上角还可按需单独切换图表/数值视图或手动刷新。",
        targets: ["dashboard-stat-card"],
        placement: "top",
      },
      {
        id: "admin-guide-entry",
        title: "随时重温与主题切换",
        description:
          "右上角支持随时切换亮/暗主题；点击「新手引导」可重播入门指引，或针对当前业务页面随时打开专题防踩坑指南。",
        targets: ["header-guide-trigger"],
        placement: "bottomRight",
      },
    ],
  },
  [TOUR_IDS.reviewerIntro]: {
    id: TOUR_IDS.reviewerIntro,
    label: "审核工作台入门引导",
    summary: "工作城市隔离、双队列与合规核验红线",
    kind: "intro",
    roleScope: "reviewer-only",
    entryPath: "/review/listings",
    matchPath: (pathname) => normalizePath(pathname) === "/review/listings",
    steps: [
      {
        id: "reviewer-welcome",
        title: "欢迎进入审核工作台",
        description:
          "审核工作台承担「档案审核」与「报告审核」两类待办队列。所有队列查询、凭证预览与审批操作均按授权城市严格隔离。",
      },
      {
        id: "reviewer-city-bar",
        title: "先选定工作城市上下文",
        description:
          "开始审核前请在顶部选择「工作城市」，切换后列表与统计会立即刷新为该城市数据。若未看到目标城市，请联系管理员在「会员治理」中配置动态分城授权。",
        targets: ["review-city-bar"],
        placement: "bottomLeft",
      },
      {
        id: "reviewer-nav",
        title: "双审核队列分工",
        description:
          "「档案审核」用于核验主体合规并放行后续发布；「报告审核」用于审批体验报告、核验私有凭证以及判定实拍素材奖励。",
        targets: ["console-sidebar", "console-mobile-nav"],
        placement: "right",
      },
      {
        id: "reviewer-queue-compliance",
        title: "队列筛选与合规核验红线",
        description:
          "默认展示待处理队列，筛选条件与 URL 同步可直接分享。进入详情页后，三项合规确认（年满 18 周岁、内容合法、发布授权）须逐项人工核对勾选；若提交遇 409 乐观锁冲突，请刷新后基于最新资料重新核对。",
        targets: ["review-queue-overview"],
        placement: "bottom",
      },
      {
        id: "reviewer-guide-entry",
        title: "随时重温审核指引",
        description:
          "点击顶部栏「新手引导」可随时重播审核入门指引，或在审核队列与详情页直接查看审核专题要点。",
        targets: ["header-guide-trigger"],
        placement: "bottomRight",
      },
    ],
  },
  [TOUR_IDS.reviewWorkflow]: {
    id: TOUR_IDS.reviewWorkflow,
    label: "审核工作台指引",
    summary: "工作城市隔离、三项合规确认与凭证/奖励区分",
    kind: "topic",
    roleScope: "all",
    entryPath: "/review/listings",
    matchPath: (pathname) => pathname.startsWith("/review"),
    steps: [
      {
        id: "topic-review-city",
        title: "工作城市严格隔离",
        description:
          "审核请求通过当前选中的工作城市发送隔离上下文；切换顶部城市会立即刷新队列与统计。无授权城市时需由管理员在「会员治理」分配动态分城权限。",
        targets: ["review-city-bar"],
        placement: "bottomLeft",
      },
      {
        id: "topic-review-queue",
        title: "队列筛选与链接协作",
        description:
          "档案审核与报告审核的筛选条件均同步至 URL，可直接复制链接定位同一批记录；点击行内「打开档案 / 打开报告」即可进入分屏审核视图。",
        targets: ["review-queue-overview"],
        placement: "bottom",
      },
      {
        id: "topic-review-compliance",
        title: "三项合规确认与 409 并发保护",
        description:
          "详情页中的「已核验主体年满 18 周岁、已确认内容合法、已确认获得发布授权」默认不勾选，必须逐项人工核对。所有审批提交携带数据版本，遇 409 冲突时请刷新后重新核对。",
        targets: ["review-decision-compliance", "review-queue-overview"],
        placement: "left",
      },
      {
        id: "topic-review-evidence-bonus",
        title: "区分私有凭证核验与实拍奖励",
        description:
          "报告审批中，「私有体验凭证核验通过」关联信誉评价且仅在凭证就绪后可选；「获准公开实拍素材奖励」为独立积分奖励，二者需分别判定。私有凭证仅限当前会话预览，切勿外传或留存本地。",
        targets: ["review-decision-flags", "review-queue-overview"],
        placement: "left",
      },
    ],
  },
  [TOUR_IDS.coldStartSetup]: {
    id: TOUR_IDS.coldStartSetup,
    label: "冷启动建站指引",
    summary: "地区站点 → 标签字典 → 车库档案 → 审核核验",
    kind: "topic",
    roleScope: "admin",
    entryPath: "/admin/regions",
    matchPath: (pathname) =>
      pathname.startsWith("/admin/regions") ||
      pathname.startsWith("/admin/tags") ||
      pathname.startsWith("/admin/listings"),
    steps: [
      {
        id: "topic-cold-chain",
        title: "冷启动建站标准依赖链",
        description:
          "启用新城市站点请严格按顺序推进：地区站点（城市与行政区）→ 标签字典 → 车库档案 → 审核核验 → 发布上架。前置字典未启用会导致下游表单无法选择对应选项。",
      },
      {
        id: "topic-cold-regions",
        title: "第一步：配置城市与行政区",
        description:
          "在「地区站点」先新建并启用城市（填写唯一城市代码与站点域名），再展开行政区面板为该城市配置启用状态的行政区，供档案归属与 C 端筛选使用。",
        targets: ["regions-header", "regions-main"],
        placement: "bottom",
      },
      {
        id: "topic-cold-tags",
        title: "第二步：维护标签组与标签字典",
        description:
          "在「标签字典」中按单选或多选属性创建标签组，并补充启用状态的标签项；车库档案的特征标注与前台组合筛选均依赖此处字典。",
        targets: ["tags-header", "console-sidebar", "console-mobile-nav"],
        placement: "bottom",
      },
      {
        id: "topic-cold-listings",
        title: "第三步：录入档案并提交审核核验",
        description:
          "在「车库档案」中按城市与行政区录入档案基础信息、报价档位、联系入口与合规格媒体。新建档案默认为待核验草稿，须在「档案审核」通过三项合规核验后方可发布上架。",
        targets: ["listings-header", "listings-filters", "console-sidebar", "console-mobile-nav"],
        placement: "bottom",
      },
    ],
  },
  [TOUR_IDS.memberGovernance]: {
    id: TOUR_IDS.memberGovernance,
    label: "会员治理与调账风控",
    summary: "自锁保护、审核员动态分城与双账本幂等调账",
    kind: "topic",
    roleScope: "admin",
    entryPath: "/admin/users",
    matchPath: (pathname) =>
      pathname.startsWith("/admin/users") || pathname.startsWith("/admin/incentives/accounts"),
    steps: [
      {
        id: "topic-member-self-lock",
        title: "账号治理与当前账号自锁保护",
        description:
          "在「会员治理」可按状态、角色与 Telegram 绑定检索会员并进入详情。系统内置当前登录账号自锁保护，禁止管理员误封禁自身或移除自己的管理员角色。",
        targets: ["users-overview", "user-detail-header"],
        placement: "bottom",
      },
      {
        id: "topic-member-city-grant",
        title: "动态分城授权仅面向审核员",
        description:
          "角色调整与「动态分城」配置位于会员详情的治理面板。动态分城仅对拥有 REVIEWER 角色的账号生效，用于控制其审核工作台可见城市；所有治理变更均需填写 1–500 字操作理由留痕。",
        targets: ["user-governance-panel", "users-overview"],
        placement: "top",
      },
      {
        id: "topic-member-ledger",
        title: "双账本人工调账与幂等风控",
        description:
          "进入「查看双账本与人工调账」可核对可用积分、冻结积分与信誉分。人工调账仅作用于可用积分或信誉分，绝不动用竞拍冻结额；系统自动生成 UUID 幂等键并在重试期间保持不变，防止网络抖动重复记账。",
        targets: ["incentive-account-summary", "incentive-adjust-trigger", "user-detail-header"],
        placement: "bottom",
      },
    ],
  },
  [TOUR_IDS.opsAndTimeSafety]: {
    id: TOUR_IDS.opsAndTimeSafety,
    label: "时间基准与高危运维提示",
    summary: "UTC 与本地时间口径、全站凭证销毁与 traceId 排障",
    kind: "topic",
    roleScope: "admin",
    entryPath: "/admin/ops/media",
    matchPath: (pathname) =>
      pathname.startsWith("/admin/ops/media") ||
      pathname.startsWith("/admin/ops/events") ||
      pathname.startsWith("/admin/audit-logs") ||
      pathname.startsWith("/admin/auctions"),
    steps: [
      {
        id: "topic-ops-timezone",
        title: "分清 UTC 与本地时间基准",
        description:
          "竞拍排期录入和创建时间筛选使用 UTC。场次列表与详情按本地时区显示开始和截止时间，列表的实际截止时间可悬停查看 UTC。限时活动排期、发言日榜和事件、凭证运维使用 UTC。通知条和公告列表显示本地时间，操作审计同时列出本地时间和 UTC。",
        targets: ["auctions-header", "ops-events-header", "audit-header", "ops-media-header"],
        placement: "bottom",
      },
      {
        id: "topic-ops-purge",
        title: "人工销毁凭证作用于全站且不可逆",
        description:
          "「私有凭证运维」的统计与列表支持按城市筛选，但「人工销毁凭证」针对全站到期凭证执行物理清理，操作不可逆且强制留存操作理由，请务必二次确认后再执行。",
        targets: ["ops-media-purge", "ops-media-header"],
        placement: "bottomRight",
      },
      {
        id: "topic-ops-trace",
        title: "事件重投与审计 traceId 排障",
        description:
          "在「事件投递运维」可对失败的异步事件执行单条或批量重投；当接口报错或核查历史变更时，可复制错误提示中的 traceId 前往「操作审计」精准定位操作者、当时角色与请求上下文。",
        targets: ["ops-events-actions", "audit-filters", "ops-media-header"],
        placement: "bottom",
      },
    ],
  },
};

/** 返回当前角色适用的默认入门引导 ID。 */
export function getIntroTourId(account: ConsoleAccount): TourId | null {
  if (isAdminAccount(account)) return TOUR_IDS.adminIntro;
  if (isReviewerOnlyAccount(account)) return TOUR_IDS.reviewerIntro;
  return null;
}

/** 返回当前角色在顶部菜单中可见的业务专题引导列表。 */
export function getVisibleTopicTours(account: ConsoleAccount): readonly TourDefinition[] {
  const admin = isAdminAccount(account);
  const allTopics: readonly TourDefinition[] = [
    CONSOLE_TOURS[TOUR_IDS.reviewWorkflow],
    CONSOLE_TOURS[TOUR_IDS.coldStartSetup],
    CONSOLE_TOURS[TOUR_IDS.memberGovernance],
    CONSOLE_TOURS[TOUR_IDS.opsAndTimeSafety],
  ];
  return allTopics.filter((tour) => admin || tour.roleScope === "all");
}

/** 匹配当前路由可直接启动的专属引导（首页匹配对应入门引导，其余页匹配业务专题）。 */
export function matchPageTour(pathname: string, account: ConsoleAccount): TourDefinition | null {
  const introId = getIntroTourId(account);
  if (introId) {
    const intro = CONSOLE_TOURS[introId];
    if (intro.matchPath(pathname)) return intro;
  }

  for (const topic of getVisibleTopicTours(account)) {
    if (topic.matchPath(pathname)) return topic;
  }
  return null;
}

const DRAFT_SENSITIVE_PATTERNS: readonly RegExp[] = [
  /\/new$/,
  /^\/review\/listings\/[^/]+$/,
  /^\/review\/reports\/[^/]+$/,
  /^\/admin\/listings\/[^/]+$/,
  /^\/admin\/collections\/[^/]+$/,
  /^\/admin\/auctions\/(?!qualifications(?:\/|$))[^/]+$/,
  /^\/admin\/content\/(?:notices|announcements|entertainments|faqs)\/[^/]+$/,
  /^\/admin\/incentives\/activities\/[^/]+$/,
];

/**
 * 判断当前路由是否属于表单编辑页或审核详情页。
 *
 * Why：在这些页面直接跨路由跳转专题引导可能导致未保存草稿或已人工勾选的审核项丢失，
 * 因此在触发需要切换路由的引导前应先征得用户确认。
 */
export function isDraftSensitivePath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return DRAFT_SENSITIVE_PATTERNS.some((pattern) => pattern.test(path));
}
