import { Skeleton } from "@student-union/ui";
import type { ReactElement } from "react";

export function ReaderSkeleton({
  variant = "rows",
}: {
  variant?: "rows" | "article";
}): ReactElement {
  return (
    <section aria-busy="true" aria-label="正在加载内容" className="min-w-0">
      {variant === "article" ? (
        <div className="grid gap-4">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="mt-2 aspect-video w-full rounded-2xl" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-5/6" />
        </div>
      ) : (
        <div className="divide-y divide-border/60 rounded-2xl bg-surface-subtle px-4">
          {["w-4/5", "w-11/12", "w-3/5"].map((width) => (
            <div key={width} className="grid gap-3 py-5">
              <Skeleton className="h-4 w-2/5 bg-secondary" />
              <Skeleton className={`h-3 bg-secondary ${width}`} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
