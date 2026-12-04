import { formatLocal } from "@student-union/domain";
import type { ReactElement } from "react";

export function PostMeta({
  publishedAt,
  label,
}: {
  publishedAt?: string | undefined;
  label?: string | undefined;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
      {label && <span>{label}</span>}
      {publishedAt && (
        <time dateTime={publishedAt} className="tabular-nums">
          {formatLocal(publishedAt, undefined, "yyyy-MM-dd")}
        </time>
      )}
    </div>
  );
}
