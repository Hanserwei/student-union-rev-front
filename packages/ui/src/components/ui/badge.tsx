import { useRender } from "@base-ui/react/use-render";
import type { ReactElement } from "react";
import type { BadgeProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

const variants = {
  default: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  outline: "border border-border text-foreground",
  info: "bg-primary-soft text-primary-soft-foreground",
  success: "bg-success-soft text-success-soft-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
  destructive: "bg-destructive-soft text-destructive-soft-foreground",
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
        "inline-flex min-w-0 items-center gap-1 align-middle rounded-full px-2 py-1 text-[11px] leading-none font-medium tabular-nums",
        variants[variant],
        className,
      ),
    },
  });
}
