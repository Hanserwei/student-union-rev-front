import { Button as BaseButton } from "@base-ui/react/button";
import type { ReactElement } from "react";
import type { ButtonProps } from "../../lib/component-props";
import { focusRing } from "../../lib/control-styles";
import { cn } from "../../lib/utils";

const variants = {
  default:
    "bg-primary text-primary-foreground shadow-xs hover:shadow-card hover:brightness-95 active:brightness-90",
  outline: "border-border bg-surface-subtle text-foreground hover:bg-muted active:bg-accent",
  ghost: "text-foreground hover:bg-accent hover:text-accent-foreground active:bg-accent",
  destructive:
    "bg-destructive text-destructive-foreground hover:brightness-95 active:brightness-90",
} as const;

const sizes = {
  default: "min-h-11 min-w-11 px-4 md:min-h-(--control-height)",
  sm: "min-h-11 min-w-11 px-3 text-xs md:compact:min-h-8",
  icon: "size-11 rounded-full p-0 md:size-(--control-height)",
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
          "inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent text-sm font-medium motion-safe:transition-[background-color,color,border-color,box-shadow,scale,filter] motion-safe:duration-150 motion-safe:active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}
