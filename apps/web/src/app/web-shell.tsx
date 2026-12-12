import { Button, Toaster } from "@student-union/ui";
import { Link, Outlet, useLocation, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Moon, Search, Sun } from "lucide-react";
import { type ReactElement, useLayoutEffect } from "react";
import { CityPicker } from "../features/regions";
import { useTheme } from "../lib/theme";
import { MainNavigation } from "./main-navigation";

const topLevelNames = new Map([
  ["/", "车库"],
  ["/collections", "专区"],
  ["/discover", "发现"],
  ["/me", "我的"],
]);
const accountNames = new Map([
  ["/login", "登录"],
  ["/register", "注册"],
  ["/me/profile", "编辑资料"],
  ["/me/security", "账号安全"],
  ["/me/favorites", "我的收藏"],
  ["/me/invites", "我的邀请"],
  ["/me/reports", "我的报告"],
  ["/me/points", "积分明细"],
  ["/me/badges", "徽章殿堂"],
  ["/me/tasks", "任务中心"],
  ["/me/activities", "限时活动"],
  ["/me/ranking", "发言排行"],
  ["/auctions", "积分竞拍"],
  ["/me/auctions", "我的参拍"],
]);
const secondaryNames = new Map([
  ["search", "搜索档案"],
  ["listings", "档案详情"],
  ["reports", "公开报告"],
  ["collections", "专区详情"],
  ["announcements", "公告详情"],
  ["entertainments", "娱乐详情"],
  ["debug", "连接检测"],
  ["auctions", "场次详情"],
]);

export function WebShell(): ReactElement {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = useLocation({
    select: (location) => location.pathname.replace(/\/$/, "") || "/",
  });
  const primary = topLevelNames.has(pathname);
  const wide = primary || pathname === "/search" || pathname.startsWith("/collections/");
  const title =
    topLevelNames.get(pathname) ??
    accountNames.get(pathname) ??
    (pathname.startsWith("/me/activities/") ? "活动详情" : undefined) ??
    (pathname.endsWith("/report/new") ? "写体验报告" : undefined) ??
    secondaryNames.get(pathname.split("/")[1] ?? "") ??
    "页面";
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColor) themeColor.content = getComputedStyle(document.body).backgroundColor;
  }, [theme]);
  useLayoutEffect(() => {
    document.title = `${title} · Student Union`;
  }, [title]);
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 h-(--header-height) bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-full max-w-5xl items-center gap-2 px-3.5 sm:px-6 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          {primary ? (
            <CityPicker />
          ) : (
            <div className="grid w-full min-w-0 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2 md:flex">
              <Button
                variant="ghost"
                size="icon"
                aria-label="返回"
                onClick={() => {
                  if (router.history.canGoBack()) router.history.back();
                  else void router.navigate({ to: "/" });
                }}
              >
                <ArrowLeft size={20} aria-hidden />
              </Button>
              <span className="truncate text-center text-base font-semibold">{title}</span>
            </div>
          )}
          <MainNavigation />
          {primary && (
            <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
              <Link
                to="/search"
                aria-label="搜索档案"
                className="@container flex min-h-11 min-w-11 flex-1 items-center gap-2 rounded-full bg-card px-3.5 text-sm text-muted-foreground shadow-card ring-1 ring-border/50 hover:bg-surface-subtle active:bg-muted motion-safe:transition-[background-color,scale] motion-safe:active:scale-[0.98] md:max-w-52"
              >
                <Search size={17} className="shrink-0 text-foreground" aria-hidden />
                <span className="hidden truncate @min-[10.5rem]:inline">搜索编号、花名或地标</span>
                <span className="truncate @min-[10.5rem]:hidden">搜索档案</span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "切换为亮色" : "切换为暗色"}
              >
                {theme === "dark" ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
              </Button>
            </div>
          )}
        </div>
      </header>
      <main
        className={`mx-auto min-w-0 px-3.5 pt-4 sm:px-6 md:pt-6 ${wide ? "max-w-5xl" : "max-w-2xl"} ${primary ? "pb-(--nav-clearance) md:pb-10" : "pb-[calc(2rem+env(safe-area-inset-bottom))]"}`}
      >
        <Outlet />
      </main>
      {primary && <MainNavigation mobile />}
      <Toaster
        theme={theme}
        mobileOffset={{
          bottom: primary ? "var(--nav-clearance)" : "calc(1rem + env(safe-area-inset-bottom))",
        }}
      />
    </div>
  );
}
