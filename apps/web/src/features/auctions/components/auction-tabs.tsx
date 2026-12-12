import { Button } from "@student-union/ui";
import { motion, useReducedMotion } from "motion/react";
import { type ReactElement, useId } from "react";
import { snappySpring } from "../../../lib/motion";

export function AuctionTabs<T extends string>({
  labels,
  value,
  onChange,
}: {
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}): ReactElement {
  const selection = useId();
  // 减少动态效果时不参与共享布局，避免新选中块在首帧仍投影到上一个按钮。
  const reducedMotion = useReducedMotion();
  return (
    <fieldset aria-label="场次筛选" className="flex min-w-0 gap-2 rounded-full bg-muted p-1">
      {(Object.keys(labels) as T[]).map((tab) => (
        <Button
          key={tab}
          aria-pressed={tab === value}
          onClick={() => onChange(tab)}
          variant="ghost"
          className="relative min-h-11 min-w-11 flex-1 rounded-full border-0 px-1 text-muted-foreground hover:bg-transparent aria-pressed:font-semibold aria-pressed:text-primary motion-safe:active:scale-100"
        >
          {tab === value && (
            <motion.span
              {...(!reducedMotion && { layoutId: selection, transition: snappySpring })}
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-full bg-surface-elevated shadow-card ring-1 ring-inset ring-highlight"
            />
          )}
          <span className="relative">{labels[tab]}</span>
        </Button>
      ))}
    </fieldset>
  );
}
