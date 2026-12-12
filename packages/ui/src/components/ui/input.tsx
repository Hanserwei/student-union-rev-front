import { Input as BaseInput } from "@base-ui/react/input";
import type { ReactElement } from "react";
import type { InputProps } from "../../lib/component-props";
import { fieldStyle, focusRing } from "../../lib/control-styles";
import { cn } from "../../lib/utils";

/** 单行输入框透传原生输入属性；标签与校验提示由使用者关联。 */
export function Input({ className, ...props }: InputProps): ReactElement {
  return (
    <BaseInput
      {...props}
      data-slot="input"
      className={(state) =>
        cn(
          fieldStyle,
          focusRing,
          "min-h-11 px-3.5 py-2 md:min-h-(--control-height)",
          typeof className === "function" ? className(state) : className,
        )
      }
    />
  );
}
