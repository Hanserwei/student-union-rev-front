import { Accordion } from "@base-ui/react/accordion";
import { ChevronDown } from "lucide-react";
import type { ComponentProps, ReactElement } from "react";
import { focusRing } from "../../lib/control-styles";
import { cn } from "../../lib/utils";

/** 展开按钮关联面板，箭头随展开状态旋转。 */
export function AccordionTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof Accordion.Trigger>): ReactElement {
  return (
    <Accordion.Trigger
      {...props}
      data-slot="accordion-trigger"
      className={(state) =>
        cn(
          focusRing,
          "group flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-start text-sm font-semibold hover:bg-surface-subtle md:compact:min-h-8",
          typeof className === "function" ? className(state) : className,
        )
      }
    >
      {children}
      <ChevronDown
        size={16}
        aria-hidden
        className="shrink-0 text-muted-foreground motion-safe:transition-transform group-aria-expanded:rotate-180"
      />
    </Accordion.Trigger>
  );
}
