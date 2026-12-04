import { Skeleton } from "@student-union/ui";
import type { ReactElement } from "react";

export function ReaderSkeleton(): ReactElement {
  return (
    <section aria-busy="true" aria-label="正在加载内容" className="grid gap-3">
      {[0, 1, 2].map((key) => (
        <div key={key} className="grid gap-3 rounded-xl border border-border bg-card p-4">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
    </section>
  );
}
