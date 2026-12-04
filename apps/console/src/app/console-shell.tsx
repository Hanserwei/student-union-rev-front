import { Button } from "@student-union/ui";
import { Link, useRouterState, useSearch } from "@tanstack/react-router";
import { Building2, Layers2, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { LogoutButton } from "../features/identity";
import { useAppearance } from "../lib/appearance";
import type { ConsoleAccount } from "../lib/session";
import { useSidebar } from "../lib/sidebar";
import { adminGroups, reviewGroup } from "./console-navigation";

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
  const groups = admin ? adminGroups : [reviewGroup];
  const path = useRouterState({ select: (s) => s.location.pathname });
  const search = useSearch({ strict: false });
  const accountPage = path.startsWith("/admin/incentives/accounts/");
  const currentItem = groups
    .flatMap((group) => [...group.items])
    .filter((item) =>
      accountPage ? item.to === "/admin/users" : path === item.to || path.startsWith(`${item.to}/`),
    )
    .sort((a, b) => b.to.length - a.to.length)[0];
  const title = accountPage ? "会员双账本" : currentItem?.label;
  return (
    <div className="min-h-dvh md:flex">
      <aside
        aria-label="工作台侧栏"
        className={`border-b border-border/70 bg-surface-subtle/65 md:sticky md:top-0 md:flex md:h-dvh md:shrink-0 md:flex-col md:border-r md:border-b-0 ${collapsed ? "md:w-16" : "md:w-52"}`}
      >
        <div className="flex items-center gap-3 border-b border-border/65 px-4 py-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-xs">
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
              {title && (
                <h2
                  className={`mb-2 hidden px-2 text-xs font-medium text-muted-foreground ${collapsed ? "" : "md:block"}`}
                >
                  {title}
                </h2>
              )}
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
                    activeOptions={{ exact: currentItem?.to !== to, includeSearch: false }}
                    inactiveProps={
                      accountPage && to === "/admin/users" ? { "aria-current": "location" } : {}
                    }
                    aria-label={label}
                    title={label}
                    className="flex min-h-11 items-center gap-3 whitespace-nowrap rounded-lg border border-transparent px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:border-primary/15 aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold aria-[current=page]:text-primary-soft-foreground aria-[current=page]:shadow-xs aria-[current=location]:border-primary/15 aria-[current=location]:bg-primary-soft aria-[current=location]:font-semibold aria-[current=location]:text-primary-soft-foreground md:min-h-9"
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
