// 实心按钮沿用全局焦点间距，输入框的轮廓贴住边框，避免出现双线。
export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-ring aria-invalid:focus-visible:outline-destructive";

export const fieldStyle =
  "w-full min-w-0 rounded-lg border border-input bg-surface-subtle text-base text-foreground placeholder:text-muted-foreground hover:border-muted-foreground focus-visible:-outline-offset-1 focus-visible:bg-card aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50 md:text-sm motion-safe:transition-colors";

export const popupStyle =
  "origin-(--transform-origin) rounded-xl bg-popover text-popover-foreground shadow-float ring-1 ring-highlight outline-none motion-safe:transition-[opacity,scale] motion-safe:duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0";

export const backdropStyle =
  "fixed inset-0 z-50 bg-scrim backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0";
