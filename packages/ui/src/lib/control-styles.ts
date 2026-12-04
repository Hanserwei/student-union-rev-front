// 移动端保留 44px 热区；仅宽屏工作台采用紧凑密度。
export const focusRing =
  "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 forced-colors:focus-visible:outline-2";
export const fieldStyle =
  "w-full min-w-0 rounded-lg border border-input bg-card text-base shadow-xs transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground hover:border-muted-foreground/70 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm motion-reduce:transition-none";
export const popupStyle =
  "origin-(--transform-origin) rounded-xl bg-popover text-popover-foreground shadow-lg ring-1 ring-border/70 outline-none motion-safe:transition-[opacity,scale] motion-safe:duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0";
