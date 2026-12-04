import type { ReactElement } from "react";
import type { FieldErrorProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 仅在有错误文案时添加提示与读屏播报。 */
export function FieldError({
  children,
  className,
  ...props
}: FieldErrorProps): ReactElement | null {
  if (!children) return null;
  return (
    <p
      {...props}
      data-slot="field-error"
      role="alert"
      className={cn("text-sm leading-snug text-destructive wrap-anywhere", className)}
    >
      {children}
    </p>
  );
}
