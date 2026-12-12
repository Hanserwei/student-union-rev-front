import type { ReactElement } from "react";

const folds = Array.from(
  { length: 32 },
  (_, i) =>
    `M-10 ${122 + i * 3} C116 ${205 + i * 4} 212 ${96 - i * 3} 286 ${123 - i * 2} S384 ${98 - i * 3} 428 ${-32 + i * 3}`,
);

/** 只绘制装饰底纹，避免封面资源加载或主题切换影响卡面文字。 */
export function CardEngraving(): ReactElement {
  return (
    <svg
      aria-hidden
      viewBox="0 0 390 230"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth=".6"
      className="pointer-events-none absolute inset-0 -z-10 size-full mask-l-from-25% mask-l-to-95%"
    >
      {folds.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
