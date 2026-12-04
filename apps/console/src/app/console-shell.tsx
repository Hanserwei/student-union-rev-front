import { Button } from "@student-union/ui";
import { Link, useRouterState, useSearch } from "@tanstack/react-router";
import {
  Bell,
  BookOpen,
  Building2,
  CircleHelp,
  ClipboardCheck,
  Files,
  FolderOpen,
  History,
  Layers2,
  Link2,
  MapPinned,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  ShieldCheck,
  Sun,
  Tags,
  Users,
} from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { LogoutButton } from "../features/identity";
import { useAppearance } from "../lib/appearance";
import type { ConsoleAccount } from "../lib/session";
import { useSidebar } from "../lib/sidebar";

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
  { to: "/admin/audit-logs", label: "操作审计", icon: History },
] as const;

export function ConsoleShell({
  session,
  children,
}: {
  session: ConsoleAccount;
  children: ReactNode;
}): ReactElement {
  const { collapsed, toggle } = useSidebar();
  const { theme, toggle: toggleTheme } = useAppearance();
  const admin = session.roles?.includes("ADMIN");
  const groups = admin
    ? [
        { title: "审核工作台", items: reviewItems },
        { title: "运营管理", items: adminItems },
        { title: "内容管理", items: contentItems },
        { title: "会员与安全", items: governanceItems },
      ]
    : [{ title: "审核工作台", items: reviewItems }];
  const path = useRouterState({ select: (s) => s.location.pathname });
  const search = useSearch({ strict: false });
  const title = [...reviewItems, ...adminItems, ...contentItems, ...governanceItems].find((item) =>
    path.startsWith(item.to),
  )?.label;
  return (
    <div className="min-h-dvh md:flex">
      <aside
        aria-label="工作台侧栏"
        className={`border-b border-border bg-card md:sticky md:top-0 md:flex md:h-dvh md:shrink-0 md:flex-col md:border-r md:border-b-0 ${collapsed ? "md:w-16" : "md:w-52"}`}
      >
        <div className="flex items-center gap-3 px-4 py-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
            <Layers2 size={18} />
          </span>
          <div className={collapsed ? "md:hidden" : ""}>
            <strong className="block leading-tight">Student Union</strong>
            <span className="text-xs text-muted-foreground">运营控制台</span>
          </div>
        </div>
        <nav
          aria-label="工作台"
          className="flex gap-3 overflow-x-auto px-2 pb-2 md:grid md:min-h-0 md:gap-4 md:overflow-y-auto md:pt-3"
        >
          {groups.map(({ title, items }) => (
            <div key={title}>
              <h2
                className={`mb-2 hidden px-2 text-xs font-medium text-muted-foreground ${collapsed ? "" : "md:block"}`}
              >
                {title}
              </h2>
              <div className="flex md:grid md:gap-1">
                {items.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    search={
                      to.startsWith("/review/") && search.reviewCity
                        ? { reviewCity: search.reviewCity }
                        : {}
                    }
                    aria-label={label}
                    title={label}
                    className="flex min-h-11 items-center gap-3 whitespace-nowrap rounded-md px-3 text-sm text-muted-foreground hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-accent-foreground md:min-h-9"
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span className={collapsed ? "md:hidden" : ""}>{label}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <Button
          variant="ghost"
          className="m-2 mt-auto hidden md:inline-flex"
          aria-label={collapsed ? "展开侧栏" : "收起侧栏"}
          onClick={toggle}
        >
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </Button>
      </aside>
      <div className="min-w-0 grow">
        <header className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 lg:px-7">
          <div className="flex items-center gap-2 text-sm">
            <Building2 size={16} className="text-muted-foreground" />
            工作台 <span className="text-muted-foreground">/</span> {title}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="max-w-32 truncate font-medium">
              {session.displayName || session.username || "当前用户"}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={theme === "dark" ? "切换为亮色" : "切换为暗色"}
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
            <LogoutButton />
          </div>
        </header>
        <main className="mx-auto min-w-0 max-w-screen-2xl p-4 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
