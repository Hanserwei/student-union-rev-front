import { ImageOff, Play } from "lucide-react";
import { type ReactElement, useState } from "react";
import type { GalleryItem } from "./gallery-items";

interface GalleryPreviewProps {
  item: GalleryItem;
  label: string;
  onOpen: () => void;
}

export function GalleryPreview({ item, label, onOpen }: GalleryPreviewProps): ReactElement {
  const [failed, setFailed] = useState(false);
  const preview = item.thumbnail ?? (item.video ? undefined : item.src);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      className="relative flex h-full w-full shrink-0 snap-center items-center justify-center bg-muted text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    >
      {preview && !failed ? (
        <img
          alt=""
          src={preview}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        !item.video && <ImageOff aria-hidden="true" className="size-8" />
      )}
      {item.video && (
        <span className="absolute grid size-14 place-items-center rounded-full bg-background/85 text-foreground">
          <Play aria-hidden="true" className="size-6" />
        </span>
      )}
    </button>
  );
}
