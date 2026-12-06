import { Skeleton } from "antd";
import type { ReactElement } from "react";

interface TagsSkeletonProps {
  narrow: boolean;
}

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;

/**
 * 与标签字典主从分栏结构对齐的首次加载骨架屏。
 */
export function TagsSkeleton({ narrow }: TagsSkeletonProps): ReactElement {
  return (
    <div className={narrow ? "grid gap-4" : "flex items-start gap-4"}>
      {narrow ? (
        <div className="rounded-xl border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-bg-container)] p-3">
          <Skeleton.Input active block />
        </div>
      ) : (
        <div className="w-[300px] shrink-0 rounded-xl border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-bg-container)] p-4">
          <Skeleton active title={{ width: "45%" }} paragraph={{ rows: 6 }} />
        </div>
      )}
      <div className="min-w-0 flex-1 rounded-xl border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-bg-container)] p-5">
        <div className="border-b border-[var(--ant-color-border-secondary)] pb-4">
          <Skeleton active title={{ width: "36%" }} paragraph={{ rows: 1, width: "52%" }} />
        </div>
        <div className="divide-y divide-[var(--ant-color-border-secondary)]">
          {SKELETON_ROWS.map((row) => (
            <div key={row} className="flex min-h-12 items-center justify-between gap-4 py-2">
              <Skeleton active title={{ width: "28%" }} paragraph={{ rows: 1, width: "44%" }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
