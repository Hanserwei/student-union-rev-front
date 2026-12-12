import { Skeleton } from "@student-union/ui";
import type { ReactElement } from "react";
import { captionClass, coverClass, listingGridClass } from "./listing-layout";

export function ListingGridSkeleton(): ReactElement {
  return (
    <section aria-label="正在加载档案" aria-busy="true" className={listingGridClass}>
      {["a", "b", "c", "d", "e", "f", "g", "h"].map((key) => (
        <div key={key}>
          <Skeleton className={coverClass} />
          <div className={captionClass}>
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-3 w-3/5" />
            <div className="flex gap-1">
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
