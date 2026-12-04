import { useRender } from "@base-ui/react/use-render";
import type { ReactElement } from "react";
import type { BadgeProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

const variants = {
  default: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  outline: "border-border text-foreground",
  info: "border-primary/20 bg-primary-soft text-primary-soft-foreground",
  success: "border-success/20 bg-success-soft text-success-soft-foreground",
  warning: "border-warning/20 bg-warning-soft text-warning-soft-foreground",
  destructive: "border-destructive/20 bg-destructive-soft text-destructive-soft-foreground",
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
        "inline-flex items-center gap-1 align-middle rounded-full border border-transparent px-2 py-0.5 text-[11px] leading-tight font-medium tabular-nums",
        variants[variant],
        className,
      ),
    },
  });
}
