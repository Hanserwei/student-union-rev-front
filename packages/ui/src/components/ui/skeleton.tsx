import type { ReactElement } from "react";
import type { SkeletonProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 读屏忽略装饰性的占位块；减少动态效果偏好下显示静态色块。 */
export function Skeleton({ className, ...props }: SkeletonProps): ReactElement {
  return (
    <div
      {...props}
      aria-hidden="true"
      data-slot="skeleton"
      className={cn("rounded-md bg-muted motion-safe:animate-pulse", className)}
    />
  );
}
