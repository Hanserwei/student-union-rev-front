import { useRender } from "@base-ui/react/use-render";
import type { ReactElement } from "react";
import type { BadgeProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

const variants = {
  default: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  outline: "border-border text-foreground",
  destructive: "bg-destructive text-destructive-foreground",
} as const;

/** 紧凑标签默认呈现为 span；可用 render 组合具有语义的原生元素。 */
export function Badge({
  variant = "default",
  render,
  ref,
  className,
  ...props
}: BadgeProps): ReactElement {
  return useRender({
    defaultTagName: "span",
    render,
    ref,
    props: {
      ...props,
      "data-slot": "badge",
      className: cn(
        "inline-flex items-center gap-1 rounded-full border border-transparent px-2 py-0.5 text-xs font-medium",
        variants[variant],
        className,
      ),
    },
  });
}
