import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ReactElement } from "react";
import type { DialogContentProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";
import { Button } from "./button";

/** 通过 Portal 显示居中面板；关闭时 Base UI 会将焦点还给触发器。 */
export function DialogContent({
  children,
  className,
  showCloseButton = true,
  ...props
}: DialogContentProps): ReactElement {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop
        data-slot="dialog-backdrop"
        className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] motion-safe:transition-opacity motion-safe:duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0"
      />
      <Dialog.Popup
        {...props}
        data-slot="dialog-content"
        className={(state) =>
          cn(
            "fixed left-1/2 top-1/2 z-50 grid max-h-[90dvh] w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-2xl ring-1 ring-border/70 bg-popover p-(--surface-padding) text-popover-foreground shadow-lg focus:outline-none motion-safe:transition-[opacity,scale] motion-safe:duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0",
            showCloseButton && "[&>h2:first-child]:pe-10",
            typeof className === "function" ? className(state) : className,
          )
        }
      >
        {children}
        {showCloseButton && (
          <Dialog.Close
            aria-label="关闭弹窗"
            render={
              <Button
                size="icon"
                variant="ghost"
                className="absolute end-2 top-2 text-muted-foreground"
              />
            }
          >
            <X size={17} aria-hidden />
          </Dialog.Close>
        )}
      </Dialog.Popup>
    </Dialog.Portal>
  );
}
