import { Tooltip as Base } from "@base-ui/react/tooltip";
import type { ReactElement } from "react";
import { popupStyle } from "../../lib/control-styles";
import type { TooltipProps } from "../../lib/overlay-props";
import { cn } from "../../lib/utils";

/** 为紧凑控件提供可由鼠标和键盘访问的辅助说明。触发器应自带可访问名称。 */
export function Tooltip({ trigger, children }: TooltipProps): ReactElement {
  return (
    <Base.Root>
      <Base.Trigger render={trigger} />
      <Base.Portal>
        <Base.Positioner side="top" sideOffset={6} collisionPadding={8} className="z-80">
          <Base.Popup
            data-slot="tooltip"
            className={cn(
              popupStyle,
              "max-w-[min(20rem,var(--available-width))] rounded-lg px-2.5 py-1.5 text-xs leading-relaxed wrap-anywhere",
            )}
          >
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
