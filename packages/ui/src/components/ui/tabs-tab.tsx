import { Tabs } from "@base-ui/react/tabs";
import type { ComponentProps, ReactElement } from "react";
import { focusRing } from "../../lib/control-styles";
import { cn } from "../../lib/utils";

/** 以 value 配对面板；选中状态和焦点由 Base UI 同步。 */
export function TabsTab({ className, ...props }: ComponentProps<typeof Tabs.Tab>): ReactElement {
  return (
    <Tabs.Tab
      {...props}
      data-slot="tabs-tab"
      className={(state) =>
        cn(
          focusRing,
          "min-h-11 min-w-11 rounded-md px-3 py-1 text-sm font-medium text-muted-foreground hover:text-foreground data-active:bg-surface-elevated data-active:text-foreground data-active:shadow-card data-active:ring-1 data-active:ring-highlight data-disabled:opacity-50 motion-safe:transition-[background-color,color,box-shadow] md:compact:min-h-8",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}
