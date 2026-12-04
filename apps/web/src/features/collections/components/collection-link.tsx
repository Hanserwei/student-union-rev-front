import type { components } from "@student-union/api-client";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { CoverImage } from "../../../lib/cover-image";

export function CollectionLink({
  collection,
  compact = false,
}: {
  collection: components["schemas"]["CollectionCard"];
  compact?: boolean;
}): ReactElement | null {
  if (!collection.slug || !collection.title) return null;
  return (
    <Link
      to="/collections/$slug"
      params={{ slug: collection.slug }}
      className={`flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors active:bg-accent ${compact ? "w-60 shrink-0 snap-start" : ""}`}
    >
      <CoverImage src={collection.coverUrl} className="size-16 rounded-lg" />
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-semibold leading-snug">{collection.title}</h2>
        {collection.description && (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {collection.description}
          </p>
        )}
        <p className="mt-1 text-xs font-medium tabular-nums text-primary">
          {collection.matchingCount} 份档案
        </p>
      </div>
    </Link>
  );
}
