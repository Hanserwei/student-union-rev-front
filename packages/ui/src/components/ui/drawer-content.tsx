import { Drawer } from "@base-ui/react/drawer";
import type { ReactElement } from "react";
import type { DrawerContentProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 默认从底部打开；面板跟随 Root 的滑动方向和 Base UI 的手势位移。 */
export function DrawerContent({ children, className, ...props }: DrawerContentProps): ReactElement {
  return (
    <Drawer.Portal>
      <Drawer.Backdrop
        data-slot="drawer-backdrop"
        className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] motion-safe:transition-opacity motion-safe:duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0"
      />
      <Drawer.Viewport className="pointer-events-none fixed inset-0 z-50">
        <Drawer.Popup
          {...props}
          data-slot="drawer-popup"
          className={(state) =>
            cn(
              "pointer-events-auto absolute max-h-[90dvh] overflow-y-auto overscroll-contain ring-1 ring-border/70 bg-popover text-popover-foreground shadow-lg focus:outline-none",
              "motion-safe:transition-[translate] motion-safe:duration-250 motion-safe:ease-out data-swiping:transition-none",
              "data-[swipe-direction=down]:data-starting-style:translate-y-full data-[swipe-direction=down]:data-ending-style:translate-y-full data-[swipe-direction=up]:data-starting-style:-translate-y-full data-[swipe-direction=up]:data-ending-style:-translate-y-full",
              "data-[swipe-direction=left]:data-starting-style:-translate-x-full data-[swipe-direction=left]:data-ending-style:-translate-x-full data-[swipe-direction=right]:data-starting-style:translate-x-full data-[swipe-direction=right]:data-ending-style:translate-x-full",
              "translate-x-(--drawer-swipe-movement-x) translate-y-[calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y,0px))]",
              "data-[swipe-direction=down]:inset-x-0 data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:rounded-t-2xl data-[swipe-direction=down]:pb-[env(safe-area-inset-bottom)] group/drawer",
              "data-[swipe-direction=up]:inset-x-0 data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:rounded-b-lg",
              "data-[swipe-direction=left]:inset-y-0 data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:max-h-full data-[swipe-direction=left]:w-[min(24rem,90vw)]",
              "data-[swipe-direction=right]:inset-y-0 data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:max-h-full data-[swipe-direction=right]:w-[min(24rem,90vw)]",
              typeof className === "function" ? className(state) : className,
            )
          }
        >
          <div
            aria-hidden="true"
            className="mx-auto mt-2 hidden h-1 w-10 rounded-full bg-muted-foreground/25 group-data-[swipe-direction=down]/drawer:block"
          />
          <Drawer.Content data-slot="drawer-content" className="grid gap-4 p-(--surface-padding)">
            {children}
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  );
}
