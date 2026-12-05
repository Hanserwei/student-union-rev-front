import {
  AppstoreOutlined,
  BankOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  MoonOutlined,
  SunOutlined,
} from "@ant-design/icons";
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
import { useAppearance } from "../lib/appearance";
import type { ConsoleAccount } from "../lib/session";
import { useSidebar } from "../lib/sidebar";
import {
  buildGroupedMenuItems,
  buildHorizontalMenuItems,
  matchConsoleNav,
} from "./console-nav-menu";
import { adminGroups, type ConsoleNavGroup, reviewGroup } from "./console-navigation";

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
  const { collapsed, toggle } = useSidebar();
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

  if (narrow) {
    return (
      <Layout className="min-h-dvh">
        <Layout.Header
          className="flex items-center justify-between gap-2 px-3!"
          style={{
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Space size="small" className="min-w-0">
            <Button
              type="text"
              aria-label="打开导航菜单"
              icon={<MenuOutlined aria-hidden="true" />}
              onClick={() => setDrawerOpen(true)}
            />
            <Typography.Text strong className="truncate">
              {match.pageTitle || "Student Union"}
            </Typography.Text>
          </Space>
          {headerActions}
        </Layout.Header>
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
        <Layout.Content className="mx-auto w-full min-w-0 max-w-screen-2xl overflow-x-clip p-4">
          {children}
        </Layout.Content>
      </Layout>
    );
  }

  return (
    <Layout hasSider className="min-h-dvh">
      <Layout.Sider
        theme="light"
        collapsible
        collapsed={collapsed}
        trigger={null}
        width={220}
        collapsedWidth={64}
        aria-label="工作台侧栏"
        className="sticky! top-0 h-dvh shrink-0"
        style={{ borderInlineEnd: `1px solid ${token.colorBorderSecondary}` }}
      >
        <div className="flex h-full flex-col">
          <div
            className="flex h-14 shrink-0 items-center gap-3 px-4"
            style={{ borderBottom: `1px solid ${token.colorBorderSecondary}` }}
          >
            <span
              className="grid size-8 shrink-0 place-items-center rounded-md text-base"
              style={{ background: token.colorPrimary, color: token.colorTextLightSolid }}
            >
              <AppstoreOutlined aria-hidden="true" />
            </span>
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <Typography.Text strong className="block truncate">
                  Student Union
                </Typography.Text>
                <Typography.Text type="secondary" className="text-xs">
                  运营控制台
                </Typography.Text>
              </div>
            )}
          </div>
          <nav aria-label="工作台" className="min-h-0 flex-1 overflow-y-auto py-2 scrollbar-thin">
            <Menu
              mode="inline"
              selectedKeys={match.selectedKeys}
              items={buildGroupedMenuItems({ groups, match, reviewCity })}
              className="border-inline-end-0!"
            />
          </nav>
          <div className="p-2" style={{ borderTop: `1px solid ${token.colorBorderSecondary}` }}>
            <Tooltip title={collapsed ? "展开侧栏" : "收起侧栏"} placement="right">
              <Button
                type="text"
                block
                aria-label={collapsed ? "展开侧栏" : "收起侧栏"}
                icon={
                  collapsed ? (
                    <MenuUnfoldOutlined aria-hidden="true" />
                  ) : (
                    <MenuFoldOutlined aria-hidden="true" />
                  )
                }
                onClick={toggle}
              />
            </Tooltip>
          </div>
        </div>
      </Layout.Sider>
      <Layout className="min-w-0">
        <Layout.Header
          className="flex items-center justify-between gap-3"
          style={{
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Breadcrumb items={breadcrumbItems} />
          {headerActions}
        </Layout.Header>
        <Layout.Content className="mx-auto w-full min-w-0 max-w-screen-2xl overflow-x-clip p-4 lg:p-6">
          {children}
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
