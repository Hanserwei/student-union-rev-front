import { Link } from "@tanstack/react-router";
import { Compass, Grid2X2, Layers, UserRound } from "lucide-react";
import type { ReactElement } from "react";

const destinations = [
  { to: "/", label: "车库", icon: Grid2X2 },
  { to: "/collections", label: "专区", icon: Layers },
  { to: "/discover", label: "发现", icon: Compass },
  { to: "/me", label: "我的", icon: UserRound },
] as const;

export function MainNavigation({ mobile }: { mobile?: boolean }): ReactElement {
  return (
    <nav
      aria-label={mobile ? "底部导航" : "主导航"}
      className={
        mobile
          ? "fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
          : "hidden md:block"
      }
    >
      <div className={mobile ? "grid h-14 grid-cols-4 gap-2" : "flex items-center gap-2"}>
        {destinations.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/", includeSearch: false }}
            className={`flex min-h-11 min-w-11 items-center justify-center text-muted-foreground active:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-primary ${mobile ? "flex-col gap-0.5 text-[11px]" : "gap-2 rounded-lg px-3 text-sm"}`}
          >
            <Icon size={mobile ? 19 : 16} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
