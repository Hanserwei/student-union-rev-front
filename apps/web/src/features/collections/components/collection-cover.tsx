import type { components } from "@student-union/api-client";
import { Layers } from "lucide-react";
import type { ReactElement } from "react";
import { AlbumCover } from "../../../lib/album-cover";

export function CollectionCover({
  collection,
}: {
  collection: components["schemas"]["CollectionCard"] | undefined;
}): ReactElement {
  return (
    <>
      <div className="absolute inset-0 -z-10">
        <AlbumCover
          src={collection?.coverUrl}
          variant={(collection?.sortOrder ?? 1) - 1}
          className="size-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]"
        />
        <div className="absolute inset-0 bg-linear-to-t from-media-scrim/90 via-media-scrim/65 via-40% to-transparent to-80% group-data-compact:via-60% group-data-compact:to-100%" />
      </div>
      {collection && (
        <span className="mb-auto inline-flex items-center gap-1 rounded-full bg-media-scrim/70 px-2.5 py-1 text-[11px] leading-none font-medium tabular-nums backdrop-blur-md">
          <Layers aria-hidden size={13} />
          {collection.matchingCount} 份档案
        </span>
      )}
    </>
  );
}
