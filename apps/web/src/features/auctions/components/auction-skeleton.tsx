import { Skeleton } from "@student-union/ui";
import type { ReactElement } from "react";

export function AuctionSkeleton({ detail = false }: { detail?: boolean }): ReactElement {
  return (
    <section
      aria-busy="true"
      aria-label="正在加载竞拍场次"
      className={detail ? "grid gap-4" : "grid gap-3 sm:grid-cols-2"}
    >
      {(detail ? [0] : [0, 1, 2, 3]).map((i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
          {detail && <Skeleton className="aspect-[3/1] w-full rounded-none" />}
          <div className="grid gap-3 p-4">
            <div className="flex items-center gap-3">
              {!detail && <Skeleton className="size-16 shrink-0 sm:size-20" />}
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-5 w-2/3" />
              </div>
            </div>
            <Skeleton className="h-5 w-3/4" />
          </div>
        </div>
      ))}
    </section>
  );
}
