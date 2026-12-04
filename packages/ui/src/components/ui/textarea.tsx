import type { ReactElement } from "react";
import type { TextareaProps } from "../../lib/component-props";
import { cn } from "../../lib/utils";

/** 手机端保持 16px 输入字号，避免 iOS 聚焦时缩放视口。 */
export function Textarea({ className, ...props }: TextareaProps): ReactElement {
  return (
    <textarea
      {...props}
      data-slot="textarea"
      className={cn(
        "min-h-24 w-full min-w-0 resize-y rounded-lg border border-input bg-background px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-destructive disabled:opacity-50 md:text-sm",
        className,
      )}
    />
  );
}
