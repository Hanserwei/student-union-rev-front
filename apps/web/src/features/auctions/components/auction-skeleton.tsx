import { Skeleton } from "@student-union/ui";
import type { ReactElement } from "react";

export function AuctionSkeleton({ detail = false }: { detail?: boolean }): ReactElement {
  return (
    <section
      aria-busy="true"
      aria-label="正在加载竞拍场次"
      className={detail ? "grid gap-5" : "grid gap-4 sm:grid-cols-2"}
    >
      {(detail ? [0] : [0, 1, 2, 3]).map((i) => (
        <div key={i} className="grid gap-3 rounded-2xl bg-surface-subtle p-5">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-5 w-2/3" />
          {detail && <Skeleton className="h-4 w-1/2" />}
          <div className="mt-3 flex justify-between">
            <Skeleton className="h-14 w-1/3" />
            <Skeleton className="h-14 w-2/5" />
          </div>
        </div>
      ))}
      {detail && <Skeleton className="h-32 rounded-2xl" />}
    </section>
  );
}
