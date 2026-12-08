import { Link } from "@tanstack/react-router";
import type { MenuProps } from "antd";
import type { ReactElement } from "react";
import type { ConsoleNavGroup, ConsoleNavItem } from "./console-navigation";

export type ConsoleMenuItem = NonNullable<MenuProps["items"]>[number];

export interface NavMatch {
  currentItem: ConsoleNavItem | undefined;
  accountPage: boolean;
  pageTitle: string | undefined;
  selectedKeys: string[];
}

export function matchConsoleNav(groups: readonly ConsoleNavGroup[], path: string): NavMatch {
  const accountPage = path.startsWith("/admin/incentives/accounts/");
  const currentItem = groups
    .flatMap((group) => [...group.items])
    .filter((item) =>
      accountPage ? item.to === "/admin/users" : path === item.to || path.startsWith(`${item.to}/`),
    )
    .sort((a, b) => b.to.length - a.to.length)[0];
  return {
    currentItem,
    accountPage,
    pageTitle: accountPage ? "会员双账本" : currentItem?.label,
    selectedKeys: currentItem ? [currentItem.to] : [],
  };
}

interface BuildMenuOptions {
  groups: readonly ConsoleNavGroup[];
  match: NavMatch;
  reviewCity: string | undefined;
  collapsed?: boolean;
  onNavigate?: () => void;
}

function renderNavLink(
  item: ConsoleNavItem,
  { match, reviewCity, onNavigate }: Omit<BuildMenuOptions, "groups">,
): ReactElement {
  return (
    <Link
      to={item.to}
      search={item.to.startsWith("/review/") && reviewCity ? { reviewCity } : {}}
      activeOptions={{ exact: match.currentItem?.to !== item.to, includeSearch: false }}
      inactiveProps={
        match.accountPage && item.to === "/admin/users" ? { "aria-current": "location" } : {}
      }
      aria-label={item.label}
      title={item.label}
      onClick={onNavigate}
    >
      {item.label}
    </Link>
  );
}

export function buildGroupedMenuItems(options: BuildMenuOptions): ConsoleMenuItem[] {
  return options.groups.flatMap<ConsoleMenuItem>((group, index) => {
    const children: ConsoleMenuItem[] = group.items.map((item) => {
      const Icon = item.icon;
      return {
        key: item.to,
        icon: <Icon aria-hidden="true" />,
        label: renderNavLink(item, options),
      };
    });
    if (options.collapsed) {
      // 侧栏收起时改用细分割线区分业务分组，避免中文分组名被截断为“运...”等残缺文字。
      return index > 0 && group.title
        ? [{ type: "divider", key: `divider-${group.title}` }, ...children]
        : children;
    }
    if (!group.title) return children;
    return [{ type: "group", key: group.title, label: group.title, children }];
  });
}

export function buildHorizontalMenuItems(options: BuildMenuOptions): ConsoleMenuItem[] {
  return options.groups
    .flatMap((group) => [...group.items])
    .map((item) => {
      const Icon = item.icon;
      return {
        key: item.to,
        icon: <Icon aria-hidden="true" />,
        label: renderNavLink(item, options),
      };
    });
}
