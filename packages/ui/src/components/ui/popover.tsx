import { Popover as Base } from "@base-ui/react/popover";
import type { ReactElement } from "react";
import { popupStyle } from "../../lib/control-styles";
import type { PopoverContentProps } from "../../lib/overlay-props";
import { cn } from "../../lib/utils";

/** 浮层状态根；由调用方选择受控或非受控模式。 */
export const Popover = Base.Root;
/** 支持通过 render 使用现有按钮作为锚点和焦点返回目标。 */
export const PopoverTrigger = Base.Trigger;

/** 避让视口边缘的浮层，可通过 aria-label 或标题为交互区命名。 */
export function PopoverContent({
  align = "start",
  side = "bottom",
  sideOffset = 6,
  className,
  ...props
}: PopoverContentProps): ReactElement {
  return (
    <Base.Portal>
      <Base.Positioner
        align={align}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={8}
        className="z-60"
      >
        <Base.Popup
          {...props}
          data-slot="popover-content"
          className={(state) =>
            cn(
              popupStyle,
              "scrollbar-thin max-h-(--available-height) max-w-(--available-width) overflow-auto overscroll-contain p-3",
              typeof className === "function" ? className(state) : className,
            )
          }
        />
      </Base.Positioner>
    </Base.Portal>
  );
}
