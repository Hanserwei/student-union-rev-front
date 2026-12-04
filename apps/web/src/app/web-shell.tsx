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
    document.title = `${title} · Student Union`;
  }, [theme, title]);
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-13 max-w-5xl items-center justify-between gap-2 px-3.5 sm:px-6">
          {primary ? (
            <CityPicker />
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="返回"
                onClick={() => {
                  if (router.history.canGoBack()) router.history.back();
                  else void router.navigate({ to: "/" });
                }}
              >
                <ArrowLeft size={19} />
              </Button>
              <span className="truncate text-base font-semibold">{title}</span>
            </div>
          )}
          <MainNavigation />
          {primary && (
            <div className="flex items-center gap-2">
              <Link
                to="/search"
                aria-label="搜索档案"
                className="grid size-11 place-items-center rounded-lg hover:bg-accent active:bg-accent"
              >
                <Search size={19} />
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "切换为亮色" : "切换为暗色"}
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </Button>
            </div>
          )}
        </div>
      </header>
      <main
        className={`mx-auto min-w-0 px-3.5 pt-4 sm:px-6 md:pt-6 ${wide ? "max-w-5xl" : "max-w-2xl"} ${primary ? "pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-10" : "pb-[calc(2rem+env(safe-area-inset-bottom))]"}`}
      >
        <Outlet />
      </main>
      {primary && <MainNavigation mobile />}
      <Toaster theme={theme} />
    </div>
  );
}
