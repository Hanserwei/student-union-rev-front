import { Button as BaseButton } from "@base-ui/react/button";
import type { ReactElement } from "react";
import type { ButtonProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

const variants = {
  default: "bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border-border bg-card text-card-foreground hover:bg-muted",
  ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
} as const;

const sizes = {
  default: "h-(--control-height) px-4",
  sm: "h-8 px-3 text-xs",
  icon: "size-(--control-height) p-0",
} as const;

/** 按钮保留 Base UI 的键盘行为；组合链接时可通过 render 调整元素。 */
export function Button({
  variant = "default",
  size = "default",
  className,
  ...props
}: ButtonProps): ReactElement {
  return (
    <BaseButton
      {...props}
      data-slot="button"
      className={(state) =>
        cn(
          "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-transparent text-sm font-medium transition-colors active:bg-accent active:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}
