import { Button as BaseButton } from "@base-ui/react/button";
import type { ReactElement } from "react";
import type { ButtonProps } from "../../lib/component-props";
import { focusRing } from "../../lib/control-styles";
import { cn } from "../../lib/utils";

const variants = {
  default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
  outline:
    "border-border bg-card text-card-foreground shadow-xs hover:border-input hover:bg-surface-subtle",
  ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
} as const;

const sizes = {
  default: "min-h-11 min-w-11 px-4 md:min-h-(--control-height)",
  sm: "min-h-11 min-w-11 px-3 text-xs md:compact:min-h-8",
  icon: "size-11 p-0 md:size-(--control-height)",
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
          focusRing,
          "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent text-sm font-medium transition-[background-color,border-color,box-shadow,scale] motion-safe:active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
          variants[variant],
          sizes[size],
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}
