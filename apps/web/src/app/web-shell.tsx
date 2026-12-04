import { Button, Toaster } from "@student-union/ui";
import { Link, Outlet } from "@tanstack/react-router";
import { Layers2, Moon, Sun } from "lucide-react";
import { type ReactElement, useLayoutEffect } from "react";
import { useTheme } from "../lib/theme";

export function WebShell(): ReactElement {
  const { theme, toggleTheme } = useTheme();
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const dark = theme === "dark";
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5 sm:px-10">
          <Link to="/" className="flex items-center gap-3 font-semibold tracking-tight">
            <span className="brand-mark">
              <Layers2 aria-hidden="true" size={22} />
            </span>
            <span lang="en" className="text-lg">
              Student Union
            </span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={dark ? "切换为亮色" : "切换为暗色"}
          >
            {dark ? <Sun aria-hidden="true" size={19} /> : <Moon aria-hidden="true" size={19} />}
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-10 md:py-16">
        <Outlet />
      </main>
      <Toaster theme={theme} />
    </div>
  );
}
