import type { ReactElement } from "react";
import { Toaster as Sonner, type ToasterProps as SonnerProps } from "sonner";
import { cn } from "../../lib/utils";

/** 透传 Sonner 配置，每个应用的根布局只挂载一个通知出口。 */
export type ToasterProps = SonnerProps;

/** 通知默认读取共享主题颜色，业务方可覆盖 Sonner 通知配置。 */
export function Toaster({ className, toastOptions, ...props }: ToasterProps): ReactElement {
  return (
    <Sonner
      {...props}
      data-slot="sonner"
      className={cn("toaster", className)}
      toastOptions={{
        ...toastOptions,
        className: cn(
          "rounded-xl shadow-float [--normal-bg:var(--surface-elevated)] [--normal-border:var(--border)] [--normal-text:var(--popover-foreground)]",
          toastOptions?.className,
        ),
      }}
    />
  );
}
