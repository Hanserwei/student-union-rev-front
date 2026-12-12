import type { Transition, Variants } from "motion/react";

/** 用于导航选中块等短距离位移，可在连续切换时承接上一次的速度。 */
export const snappySpring = {
  type: "spring",
  stiffness: 560,
  damping: 38,
  mass: 0.75,
} satisfies Transition;

/** 面板内元素归位时略缓，接近临界阻尼，避免越过目标位置。 */
export const gentleSpring = {
  type: "spring",
  stiffness: 360,
  damping: 34,
  mass: 0.85,
} satisfies Transition;

/** 透明度单独计时，避免淡入淡出受弹簧收尾影响。 */
export const fadeTransition = {
  duration: 0.16,
  ease: "easeOut",
} satisfies Transition;

/** 局部内容首次出现时淡入并上移 6px。减少动态效果时由根部 MotionConfig 关闭位移。 */
export const fadeUpVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { y: gentleSpring, opacity: fadeTransition },
  },
  exit: { opacity: 0, transition: fadeTransition },
} satisfies Variants;
