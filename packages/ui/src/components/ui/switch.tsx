import { Switch as BaseSwitch } from "@base-ui/react/switch";
import type { ReactElement } from "react";
import type { SwitchProps } from "../../lib/component-props";
import { focusRing } from "../../lib/control-styles";
import { cn } from "../../lib/utils";

/** 操作热区覆盖整个根元素，视觉轨道居中。使用者通过 Label 或 aria-label 提供名称。 */
export function Switch({ className, ...props }: SwitchProps): ReactElement {
  return (
    <BaseSwitch.Root
      {...props}
      data-slot="switch"
      className={(state) =>
        cn(
          focusRing,
          "group inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg md:compact:min-h-8 data-disabled:cursor-not-allowed data-disabled:opacity-50",
          typeof className === "function" ? className(state) : className,
        )
      }
    >
      <span className="flex h-6 w-11 items-center rounded-full border border-input bg-muted px-0.5 shadow-inner motion-safe:transition-colors group-data-checked:border-primary group-data-checked:bg-primary">
        <BaseSwitch.Thumb className="block size-4.5 rounded-full bg-card shadow-sm ring-1 ring-input/70 motion-safe:transition-[translate,background-color] data-checked:translate-x-4.5 data-checked:bg-primary-foreground" />
      </span>
    </BaseSwitch.Root>
  );
}
