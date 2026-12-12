import type { components } from "@student-union/api-client";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { ReactElement } from "react";
import { CollectionCover } from "./collection-cover";
import { albumCard, stripCard } from "./collection-layout";

export function CollectionLink({
  collection,
  compact = false,
}: {
  collection: components["schemas"]["CollectionCard"];
  compact?: boolean;
}): ReactElement | null {
  if (!collection.slug || !collection.title) return null;
  const Title = compact ? "h3" : "h2";
  return (
    <Link
      to="/collections/$slug"
      params={{ slug: collection.slug }}
      data-compact={compact || undefined}
      className={`group relative isolate flex min-w-0 flex-col items-start justify-end overflow-hidden rounded-2xl bg-muted text-media-scrim-foreground focus-visible:-outline-offset-2 motion-safe:transition-transform motion-safe:active:scale-[0.98] ${compact ? `${stripCard} p-3 sm:p-3.5` : `${albumCard} p-4`}`}
    >
      <CollectionCover collection={collection} />
      <div className="flex w-full items-center gap-3">
        <div className="min-w-0 flex-1">
          <Title className="truncate text-base font-semibold leading-snug">
            {collection.title}
          </Title>
          {collection.description?.trim() && (
            <p className={`truncate ${compact ? "mt-0.5 text-xs" : "mt-1 text-sm"}`}>
              {collection.description}
            </p>
          )}
        </div>
        {!compact && (
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-media-scrim/60 backdrop-blur-md">
            <ArrowUpRight size={18} aria-hidden />
          </span>
        )}
      </div>
    </Link>
  );
}
