import { PictureOutlined, VideoCameraOutlined } from "@ant-design/icons";
import { safePublicMediaUrl } from "@student-union/domain";
import { Image } from "antd";
import { type ReactElement, useState } from "react";
import type { PublicMediaType } from "../public-media-upload";

interface PublicMediaThumbnailProps {
  mediaType: PublicMediaType;
  url: string;
  thumbnailUrl?: string;
  alt?: string;
  className?: string;
}

/** 预览公开图片或视频缩略图。地址缺失或加载失败时显示对应的媒体图标。 */
export function PublicMediaThumbnail({
  mediaType,
  url,
  thumbnailUrl,
  alt = "公开媒体预览",
  className,
}: PublicMediaThumbnailProps): ReactElement {
  const [failedSrc, setFailedSrc] = useState<string>();
  const thumbnail = safePublicMediaUrl(thumbnailUrl?.trim());
  const src = thumbnail ?? (mediaType === "IMAGE" ? safePublicMediaUrl(url.trim()) : undefined);
  return (
    <div
      className={`relative flex h-[106px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-tertiary)] text-[var(--ant-color-text-tertiary)] ${className ?? ""}`.trim()}
    >
      {src && failedSrc !== src ? (
        <Image
          src={src}
          alt={alt}
          width={84}
          height={106}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : mediaType === "VIDEO" ? (
        <VideoCameraOutlined className="text-lg" aria-hidden="true" />
      ) : (
        <PictureOutlined className="text-lg" aria-hidden="true" />
      )}
    </div>
  );
}
