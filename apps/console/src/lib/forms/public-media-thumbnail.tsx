import { safePublicMediaUrl } from "@student-union/domain";
import { Film, Image as ImageIcon } from "lucide-react";
import { type ReactElement, useState } from "react";
import type { PublicMediaType } from "../public-media-upload";

interface PublicMediaThumbnailProps {
  mediaType: PublicMediaType;
  url: string;
  thumbnailUrl?: string;
  alt?: string;
}

/** 预览公开图片或视频缩略图。地址缺失或加载失败时显示对应的媒体图标。 */
export function PublicMediaThumbnail({
  mediaType,
  url,
  thumbnailUrl,
  alt = "公开媒体预览",
}: PublicMediaThumbnailProps): ReactElement {
  const [failedSrc, setFailedSrc] = useState<string>();
  const thumbnail = safePublicMediaUrl(thumbnailUrl?.trim());
  const src = thumbnail ?? (mediaType === "IMAGE" ? safePublicMediaUrl(url.trim()) : undefined);
  return (
    <div className="relative flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-muted text-muted-foreground">
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : mediaType === "VIDEO" ? (
        <Film className="size-5" aria-hidden="true" />
      ) : (
        <ImageIcon className="size-5" aria-hidden="true" />
      )}
    </div>
  );
}
