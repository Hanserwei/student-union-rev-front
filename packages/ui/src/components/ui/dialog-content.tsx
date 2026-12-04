import { Dialog } from "@base-ui/react/dialog";
import type { ReactElement } from "react";
import type { DialogContentProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 通过 Portal 显示居中面板；关闭时 Base UI 会将焦点还给触发器。 */
export function DialogContent({ className, ...props }: DialogContentProps): ReactElement {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop data-slot="dialog-backdrop" className="fixed inset-0 z-50 bg-black/40" />
      <Dialog.Popup
        {...props}
        data-slot="dialog-content"
        className={(state) =>
          cn(
            "fixed left-1/2 top-1/2 z-50 grid max-h-[90dvh] w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-lg border border-border bg-popover p-(--surface-padding) text-popover-foreground shadow-lg focus:outline-none",
            typeof className === "function" ? className(state) : className,
          )
        }
      />
    </Dialog.Portal>
  );
}
