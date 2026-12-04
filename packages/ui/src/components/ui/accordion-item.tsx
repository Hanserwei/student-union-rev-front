import { Accordion } from "@base-ui/react/accordion";
import type { ComponentProps, ReactElement } from "react";
import { cn } from "../../lib/utils";

/** 以稳定 value 标识折叠项，使用细分隔线区分相邻条目。 */
export function AccordionItem({
  className,
  ...props
}: ComponentProps<typeof Accordion.Item>): ReactElement {
  return (
    <Accordion.Item
      {...props}
      data-slot="accordion-item"
      className={(state) =>
        cn(
          "border-b border-border/70",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}
