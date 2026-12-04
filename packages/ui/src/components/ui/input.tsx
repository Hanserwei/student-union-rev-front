import { Input as BaseInput } from "@base-ui/react/input";
import type { ReactElement } from "react";
import type { InputProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 单行输入框透传原生输入属性；标签与校验提示由使用者关联。 */
export function Input({ className, ...props }: InputProps): ReactElement {
  return (
    <BaseInput
      {...props}
      data-slot="input"
      className={(state) =>
        cn(
          "h-(--control-height) w-full min-w-0 rounded-md border border-input bg-background px-3 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-destructive disabled:opacity-50 md:text-sm",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}
