import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";
import type { ReactElement } from "react";
import type { CheckboxProps } from "../../lib/component-props";
import { focusRing } from "../../lib/control-styles";
import { cn } from "../../lib/utils";

/** 由调用方提供可访问名称；受控值仅随用户操作改变。 */
export function Checkbox({ className, indeterminate, ...props }: CheckboxProps): ReactElement {
  return (
    <BaseCheckbox.Root
      {...props}
      indeterminate={indeterminate}
      data-slot="checkbox"
      className={(state) =>
        cn(
          focusRing,
          "relative inline-grid size-5 shrink-0 cursor-pointer place-items-center rounded-sm border border-input bg-card text-primary-foreground shadow-xs transition-[background-color,border-color,scale] before:absolute before:size-11 data-checked:border-primary data-checked:bg-primary data-indeterminate:border-primary data-indeterminate:bg-primary motion-safe:active:scale-95 data-disabled:cursor-not-allowed data-disabled:opacity-50 md:compact:before:size-full motion-reduce:transition-none",
          typeof className === "function" ? className(state) : className,
        )
      }
    >
      <BaseCheckbox.Indicator>
        {indeterminate ? (
          <Minus aria-hidden size={14} strokeWidth={2.5} />
        ) : (
          <Check aria-hidden size={14} strokeWidth={2.5} />
        )}
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}
