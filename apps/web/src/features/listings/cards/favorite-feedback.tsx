import { motion, useReducedMotion } from "motion/react";
import type { ReactElement, ReactNode } from "react";
import { snappySpring } from "../../../lib/motion";

export function FavoriteFeedback({ children }: { children: ReactNode }): ReactElement {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      tabIndex={-1}
      {...(!reducedMotion && { whileTap: { scale: 0.92 } })}
      transition={snappySpring}
      className="pointer-events-auto shrink-0 rounded-full bg-glass shadow-card backdrop-blur-lg motion-reduce:[&>button:active]:scale-100"
    >
      {children}
    </motion.div>
  );
}
