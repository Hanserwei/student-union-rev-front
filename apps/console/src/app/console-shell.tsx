import { BankOutlined, MenuOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import { useRouterState, useSearch } from "@tanstack/react-router";
import {
  theme as antdTheme,
  Breadcrumb,
  Button,
  Drawer,
  Layout,
  Menu,
  Space,
  Tooltip,
  Typography,
} from "antd";
import { type ReactElement, type ReactNode, useEffect, useState } from "react";
import { LogoutButton } from "../features/identity";
import { ConsoleTour, GuideMenuButton } from "../features/onboarding";
import { TransferCenterDrawer, TransferCenterTrigger } from "../features/transfer";
import { useAppearance } from "../lib/appearance";
import type { ConsoleAccount } from "../lib/session";
import {
  buildGroupedMenuItems,
  buildHorizontalMenuItems,
  matchConsoleNav,
} from "./console-nav-menu";
import { adminGroups, type ConsoleNavGroup, reviewGroup } from "./console-navigation";
import { ConsoleSidebar } from "./console-sidebar";

const NARROW_VIEWPORT_QUERY = "(max-width: 767.98px)";

function useNarrowViewport(): boolean {
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && window.matchMedia(NARROW_VIEWPORT_QUERY).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(NARROW_VIEWPORT_QUERY);
    const sync = (event: MediaQueryListEvent): void => setNarrow(event.matches);
    setNarrow(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return narrow;
}

export function ConsoleShell({
  session,
  children,
}: {
  session: ConsoleAccount;
  children: ReactNode;
}): ReactElement {
  const { token } = antdTheme.useToken();
  const { theme, toggle: toggleTheme } = useAppearance();
  const narrow = useNarrowViewport();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const admin = session.roles?.includes("ADMIN");
  const groups: readonly ConsoleNavGroup[] = admin ? adminGroups : [reviewGroup];
  const path = useRouterState({ select: (s) => s.location.pathname });
  const reviewCity = useSearch({ strict: false, select: (s) => s.reviewCity });
  const match = matchConsoleNav(groups, path);

  const breadcrumbItems = [
    {
      title: (
        <Space size={6}>
          <BankOutlined aria-hidden="true" />
          <span>工作台</span>
        </Space>
      ),
    },
    ...(match.pageTitle ? [{ title: match.pageTitle }] : []),
  ];

  const headerActions = (
    <Space size="small" align="center" className="leading-normal">
      <Typography.Text strong className="hidden max-w-32 truncate leading-normal sm:block">
        {session.displayName || session.username || "当前用户"}
      </Typography.Text>
      {admin && <TransferCenterTrigger />}
      <GuideMenuButton session={session} />
      <Tooltip title={theme === "dark" ? "切换为亮色" : "切换为暗色"}>
        <Button
          type="text"
          aria-label={theme === "dark" ? "切换为亮色" : "切换为暗色"}
          icon={
            theme === "dark" ? (
              <SunOutlined aria-hidden="true" />
            ) : (
              <MoonOutlined aria-hidden="true" />
            )
          }
          onClick={toggleTheme}
        />
      </Tooltip>
      <LogoutButton />
    </Space>
  );

  // 路由内容保持在同一位置，调整窗口时编辑草稿和调账重试的幂等键才能继续沿用。
  return (
    <Layout hasSider={!narrow} className="min-h-dvh">
      {!narrow && (
        <ConsoleSidebar
          items={buildGroupedMenuItems({ groups, match, reviewCity })}
          collapsedItems={buildGroupedMenuItems({ groups, match, reviewCity, collapsed: true })}
          selectedKeys={match.selectedKeys}
        />
      )}
      <Layout className="min-w-0">
        <Layout.Header
          className="flex items-center justify-between gap-2 px-3! md:gap-3 md:px-5!"
          style={{
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          {narrow ? (
            <Space size="small" className="min-w-0">
              <Button
                type="text"
                data-tour="console-mobile-nav"
                aria-label="打开导航菜单"
                icon={<MenuOutlined aria-hidden="true" />}
                onClick={() => setDrawerOpen(true)}
              />
              <Typography.Text strong className="truncate">
                {match.pageTitle || "Student Union"}
              </Typography.Text>
            </Space>
          ) : (
            <Breadcrumb items={breadcrumbItems} />
          )}
          {headerActions}
        </Layout.Header>
        {narrow && (
          <>
            {/* 窄屏保留水平快捷导航栏，确保常用入口可一键直达且页面不发生横向溢出。 */}
            <nav
              aria-label="工作台"
              className="overflow-x-auto scrollbar-none"
              style={{
                background: token.colorBgContainer,
                borderBottom: `1px solid ${token.colorBorderSecondary}`,
              }}
            >
              <Menu
                mode="horizontal"
                disabledOverflow
                selectedKeys={match.selectedKeys}
                items={buildHorizontalMenuItems({ groups, match, reviewCity })}
                className="min-w-max border-b-0!"
              />
            </nav>
            <Drawer
              title="运营控制台"
              placement="left"
              open={drawerOpen}
              onClose={() => setDrawerOpen(false)}
              destroyOnHidden
              size={260}
              styles={{ body: { padding: 8 } }}
            >
              <Menu
                mode="inline"
                selectedKeys={match.selectedKeys}
                items={buildGroupedMenuItems({
                  groups,
                  match,
                  reviewCity,
                  onNavigate: () => setDrawerOpen(false),
                })}
                className="border-inline-end-0!"
              />
            </Drawer>
          </>
        )}
        <Layout.Content className="mx-auto w-full min-w-0 max-w-screen-2xl overflow-x-clip p-4 lg:p-6">
          {children}
        </Layout.Content>
      </Layout>
      {admin && <TransferCenterDrawer session={session} />}
      <ConsoleTour session={session} />
    </Layout>
  );
}
