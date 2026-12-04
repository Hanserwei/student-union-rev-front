import { Tabs } from "@base-ui/react/tabs";
import type { ComponentProps, ReactElement } from "react";
import { cn } from "../../lib/utils";

/** 标签底槽保留方向键导航及调用方的布局属性。 */
export function TabsList({ className, ...props }: ComponentProps<typeof Tabs.List>): ReactElement {
  return (
    <Tabs.List
      {...props}
      data-slot="tabs-list"
      className={(state) =>
        cn(
          "inline-flex max-w-full items-center gap-1 rounded-lg bg-muted/70 p-1 data-[orientation=vertical]:flex-col",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}
