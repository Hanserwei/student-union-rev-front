import { Link } from "@tanstack/react-router";
import { Compass, Grid2X2, Layers, UserRound } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactElement } from "react";
import { snappySpring } from "../lib/motion";

const destinations = [
  { to: "/", label: "车库", icon: Grid2X2 },
  { to: "/collections", label: "专区", icon: Layers },
  { to: "/discover", label: "发现", icon: Compass },
  { to: "/me", label: "我的", icon: UserRound },
] as const;

/** 两套导航同时挂载且由断点切换，选中块用不同的布局标识，避免跨视口飞动。 */
export function MainNavigation({ mobile }: { mobile?: boolean }): ReactElement {
  const reducedMotion = useReducedMotion();
  return (
    <motion.nav
      layoutRoot
      aria-label={mobile ? "底部导航" : "主导航"}
      className={
        mobile
          ? "fixed inset-x-5 bottom-(--nav-bottom) z-40 mx-auto grid h-(--nav-height) max-w-sm grid-cols-4 gap-2 rounded-full bg-glass p-1.5 shadow-nav ring-1 ring-inset ring-highlight backdrop-blur-2xl backdrop-saturate-150 md:hidden"
          : "hidden items-center gap-2 rounded-full bg-muted p-1 md:flex"
      }
    >
      {destinations.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: to === "/", includeSearch: false }}
          className={`group relative flex min-h-11 min-w-11 select-none items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:font-semibold aria-[current=page]:text-primary motion-safe:transition-colors ${mobile ? "flex-col gap-0.5 text-[11px] leading-4" : "gap-1.5 px-4 text-sm"}`}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  aria-hidden
                  {...(!reducedMotion && {
                    layoutId: mobile ? "mobile-tab" : "desktop-tab",
                    transition: snappySpring,
                  })}
                  className={`pointer-events-none absolute inset-0 rounded-full ${mobile ? "bg-primary-soft" : "bg-surface-elevated shadow-card ring-1 ring-highlight"}`}
                />
              )}
              <Icon
                aria-hidden
                className="relative z-10 motion-safe:transition-transform motion-safe:group-active:scale-90"
                size={mobile ? 21 : 17}
                strokeWidth={isActive ? 2.3 : 1.8}
              />
              <span className="relative z-10">{label}</span>
            </>
          )}
        </Link>
      ))}
    </motion.nav>
  );
}
