import type { ReactElement } from "react";
import type { TextareaProps } from "../../lib/component-props";
import { fieldStyle, focusRing } from "../../lib/control-styles";
import { cn } from "../../lib/utils";

/** 手机端保持 16px 输入字号，避免 iOS 聚焦时缩放视口。 */
export function Textarea({ className, ...props }: TextareaProps): ReactElement {
  return (
    <textarea
      {...props}
      data-slot="textarea"
      className={cn(fieldStyle, focusRing, "min-h-24 resize-y px-3.5 py-2.5", className)}
    />
  );
}
