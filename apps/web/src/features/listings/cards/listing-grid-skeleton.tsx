import { Skeleton } from "@student-union/ui";
import type { ReactElement } from "react";

export function ListingGridSkeleton(): ReactElement {
  return (
    <section
      aria-label="正在加载档案"
      aria-busy="true"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
    >
      {["a", "b", "c", "d"].map((key) => (
        <div key={key} className="overflow-hidden rounded-xl border border-border bg-card">
          <Skeleton className="aspect-[3/4] w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </section>
  );
}
