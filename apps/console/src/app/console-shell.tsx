import { Button, Toaster } from "@student-union/ui";
import { Link, Outlet } from "@tanstack/react-router";
import { Activity, Layers2, PanelLeft, ShieldCheck } from "lucide-react";
import type { ReactElement } from "react";
import { useSidebar } from "../lib/sidebar";

export function ConsoleShell(): ReactElement {
  const { collapsed, toggle } = useSidebar();
  return (
    <div className="console-shell" data-collapsed={collapsed}>
      <aside className="console-sidebar" aria-label="工作台侧栏">
        <div className="console-brand">
          <span className="brand-mark">
            <Layers2 size={22} aria-hidden="true" />
          </span>
          <span className="nav-text">
            <strong lang="en">Student Union</strong>
            <small>运营工作台</small>
          </span>
        </div>
        <nav aria-label="工作台">
          <Link to="/" activeOptions={{ exact: true }} aria-label="工作台概览">
            <Activity size={18} aria-hidden="true" />
            <span className="nav-text">工作台概览</span>
          </Link>
          <Link to="/admin-probe" aria-label="管理端探针">
            <ShieldCheck size={18} aria-hidden="true" />
            <span className="nav-text">管理端探针</span>
          </Link>
        </nav>
        <Button
          className="sidebar-toggle"
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label={collapsed ? "展开侧栏" : "收起侧栏"}
        >
          <PanelLeft size={17} aria-hidden="true" />
        </Button>
      </aside>
      <main className="min-w-0">
        <Outlet />
      </main>
      <Toaster />
    </div>
  );
}
