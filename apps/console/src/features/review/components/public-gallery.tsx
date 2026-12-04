import type { components } from "@student-union/api-client";
import { type ReactElement, useState } from "react";

function safeUrl(value: string | null | undefined): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    return;
  }
}
export function PublicGallery({
  items,
}: {
  items: readonly components["schemas"]["ListingMedia"][];
}): ReactElement {
  const [failed, setFailed] = useState<string[]>([]);
  return (
    <section className="grid gap-2">
      <h3 className="font-semibold">公开媒体</h3>
      {items.length === 0 && <p className="text-sm text-muted-foreground">未添加公开媒体</p>}
      <div className="grid gap-2 md:grid-cols-2">
        {items
          .toSorted((a, b) => a.sortOrder - b.sortOrder)
          .map((item) => {
            const url = safeUrl(item.url);
            if (!url || failed.includes(url))
              return (
                <p key={item.id ?? item.sortOrder} className="text-sm text-muted-foreground">
                  公开素材暂不可用
                </p>
              );
            return item.mediaType === "VIDEO" ? (
              <video
                key={item.id ?? url}
                controls
                preload="metadata"
                src={url}
                poster={safeUrl(item.thumbnailUrl)}
                className="max-h-56 w-full"
                onError={() => setFailed((prev) => [...prev, url])}
              >
                <track kind="captions" />
              </video>
            ) : (
              <a key={item.id ?? url} href={url} rel="noopener noreferrer" target="_blank">
                <img
                  className="max-h-56 w-full rounded-md object-contain"
                  loading="lazy"
                  src={url}
                  onError={() => setFailed((prev) => [...prev, url])}
                  alt={`公开图片 ${item.sortOrder + 1}`}
                />
              </a>
            );
          })}
      </div>
    </section>
  );
}
