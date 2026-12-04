import type { ReactElement } from "react";
import type { LabelProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 使用原生 label 建立控件名称，并保留点击标签聚焦的行为。 */
export function Label({ className, htmlFor, children, ...props }: LabelProps): ReactElement {
  return (
    <label
      {...props}
      htmlFor={htmlFor}
      data-slot="label"
      className={cn("text-sm font-medium leading-snug text-foreground", className)}
    >
      {children}
    </label>
  );
}
