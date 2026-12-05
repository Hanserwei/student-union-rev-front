import type { components } from "@student-union/api-client";
import { safePublicMediaUrl } from "@student-union/domain";

type PublicMedia =
  | components["schemas"]["ListingMediaResponse"]
  | components["schemas"]["MediaView"];

export interface GalleryItem {
  src: string;
  thumbnail: string | undefined;
  video: boolean;
}

/** 会员资源在路径中绑定城市和档案，可以直接用会话 Cookie 与视频 Range 请求。 */
function memberMediaUrl(value?: string | null): string | undefined {
  if (!value || value.includes("\\")) return undefined;
  try {
    const url = new URL(value, window.location.origin);
    if (
      url.origin !== window.location.origin ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return undefined;
    return /^\/api\/v1\/cities\/[^/]+\/listings\/[^/]+\/real-shots\/[^/]+\/(original|thumbnail)$/.test(
      url.pathname,
    )
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

export function galleryItems(
  media: readonly PublicMedia[],
  access: "public" | "member" = "public",
): GalleryItem[] {
  const resolveUrl = access === "member" ? memberMediaUrl : safePublicMediaUrl;
  return media.flatMap((item) => {
    const src = resolveUrl(item.url);
    if (!src || (item.mediaType !== "IMAGE" && item.mediaType !== "VIDEO")) return [];
    return [{ src, thumbnail: resolveUrl(item.thumbnailUrl), video: item.mediaType === "VIDEO" }];
  });
}

export interface MediaGalleryProps {
  media: readonly PublicMedia[];
  title: string;
  access?: "member" | "public";
  className?: string;
}
