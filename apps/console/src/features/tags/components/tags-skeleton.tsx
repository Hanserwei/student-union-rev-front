import { Card, Skeleton } from "antd";
import type { ReactElement } from "react";

interface TagsSkeletonProps {
  narrow: boolean;
}

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;

/**
 * 与标签字典标准 Card 主从分栏结构对齐的首次加载骨架屏。
 */
export function TagsSkeleton({ narrow }: TagsSkeletonProps): ReactElement {
  return (
    <div className={narrow ? "grid grid-cols-1 gap-4" : "flex items-start gap-4"}>
      {narrow ? (
        <Card size="small">
          <Skeleton.Input active block />
        </Card>
      ) : (
        <div className="w-[300px] shrink-0">
          <Card size="small">
            <Skeleton active title={{ width: "45%" }} paragraph={{ rows: 5 }} />
          </Card>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <Card size="small">
          <div className="border-b border-[var(--ant-color-border-secondary)] pb-3">
            <Skeleton active title={{ width: "32%" }} paragraph={false} />
          </div>
          <div className="divide-y divide-[var(--ant-color-border-secondary)]">
            {SKELETON_ROWS.map((row) => (
              <div key={row} className="flex min-h-11 items-center justify-between gap-4 py-2">
                <Skeleton active title={{ width: "40%" }} paragraph={false} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
