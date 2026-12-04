import type { ReactElement } from "react";
import type { CardProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 使用共享表面颜色与密度内边距的容器；标题层级由所在页面确定。 */
export function Card({ className, ...props }: CardProps): ReactElement {
  return (
    <div
      {...props}
      data-slot="card"
      className={cn(
        "rounded-xl border border-border/80 bg-card shadow-xs p-(--surface-padding) text-card-foreground",
        className,
      )}
    />
  );
}
