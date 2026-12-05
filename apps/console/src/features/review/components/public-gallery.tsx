import type { components } from "@student-union/api-client";
import { safePublicMediaUrl } from "@student-union/domain";
import { Image, Typography } from "antd";
import { type ReactElement, useState } from "react";

export function PublicGallery({
  items,
}: {
  items: readonly components["schemas"]["ListingMedia"][];
}): ReactElement {
  const [failed, setFailed] = useState<string[]>([]);
  const sorted = items.toSorted((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section className="grid gap-2">
      <Typography.Title level={5} className="m-0!">
        公开媒体
      </Typography.Title>
      {sorted.length === 0 ? (
        <Typography.Text type="secondary">未添加公开媒体</Typography.Text>
      ) : (
        <Image.PreviewGroup>
          <div className="grid gap-3 md:grid-cols-2">
            {sorted.map((item) => {
              const url = safePublicMediaUrl(item.url);
              if (!url || failed.includes(url)) {
                return (
                  <Typography.Text
                    key={item.id ?? item.sortOrder}
                    type="secondary"
                    className="text-sm"
                  >
                    公开素材暂不可用
                  </Typography.Text>
                );
              }
              if (item.mediaType === "VIDEO") {
                return (
                  <video
                    key={item.id ?? url}
                    controls
                    preload="metadata"
                    src={url}
                    poster={safePublicMediaUrl(item.thumbnailUrl)}
                    className="max-h-56 w-full rounded-md border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-tertiary)]"
                    onError={() => setFailed((prev) => [...prev, url])}
                  >
                    <track kind="captions" />
                  </video>
                );
              }
              return (
                <div
                  key={item.id ?? url}
                  className="overflow-hidden rounded-md border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-tertiary)]"
                >
                  <Image
                    src={url}
                    alt={`公开图片 ${item.sortOrder + 1}`}
                    className="max-h-56! w-full object-contain"
                    onError={() => setFailed((prev) => [...prev, url])}
                  />
                </div>
              );
            })}
          </div>
        </Image.PreviewGroup>
      )}
    </section>
  );
}
