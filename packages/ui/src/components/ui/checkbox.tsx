import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";

import type { ReactElement } from "react";
import type { CheckboxProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 由调用方提供可访问名称；受控值仅随用户操作改变。 */
export function Checkbox({ className, ...props }: CheckboxProps): ReactElement {
  return (
    <BaseCheckbox.Root
      {...props}
      data-slot="checkbox"
      className={(state) =>
        cn(
          "inline-grid size-5 shrink-0 place-items-center rounded-sm border border-input bg-card data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring data-disabled:opacity-50",
          typeof className === "function" ? className(state) : className,
        )
      }
    >
      <BaseCheckbox.Indicator>
        <span aria-hidden="true">✓</span>
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}
