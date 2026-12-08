import { AppstoreOutlined, MenuFoldOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import { theme as antdTheme, Button, Layout, Menu, Tooltip, Typography } from "antd";
import type { ReactElement } from "react";
import { useSidebar } from "../lib/sidebar";
import type { ConsoleMenuItem } from "./console-nav-menu";

export function ConsoleSidebar({
  items,
  collapsedItems,
  selectedKeys,
}: {
  items: ConsoleMenuItem[];
  collapsedItems?: ConsoleMenuItem[];
  selectedKeys: string[];
}): ReactElement {
  const { token } = antdTheme.useToken();
  const { collapsed, toggle } = useSidebar();
  return (
    <Layout.Sider
      theme="light"
      collapsible
      collapsed={collapsed}
      trigger={null}
      width={220}
      collapsedWidth={64}
      aria-label="工作台侧栏"
      data-tour="console-sidebar"
      className="sticky! top-0 h-dvh shrink-0"
      style={{ borderInlineEnd: `1px solid ${token.colorBorderSecondary}` }}
    >
      <div className="flex h-full flex-col">
        <div
          className={
            collapsed
              ? "flex h-14 shrink-0 items-center justify-center"
              : "flex h-14 shrink-0 items-center gap-3 px-4"
          }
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
        <nav
          aria-label="工作台"
          className={`min-h-0 flex-1 overflow-y-auto py-2 ${collapsed ? "scrollbar-none" : "scrollbar-thin"}`}
        >
          <Menu
            mode="inline"
            selectedKeys={selectedKeys}
            items={collapsed && collapsedItems ? collapsedItems : items}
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
  );
}
