import type { components } from "@student-union/api-client";
import { safeHttps } from "../links";

type PublicMedia =
  | components["schemas"]["ListingMediaResponse"]
  | components["schemas"]["MediaView"];

export interface GalleryItem {
  src: string;
  thumbnail: string | undefined;
  video: boolean;
}

export function galleryItems(media: readonly PublicMedia[]): GalleryItem[] {
  return media.flatMap((item) => {
    const src = safeHttps(item.url);
    if (!src || (item.mediaType !== "IMAGE" && item.mediaType !== "VIDEO")) return [];
    return [{ src, thumbnail: safeHttps(item.thumbnailUrl), video: item.mediaType === "VIDEO" }];
  });
}

export interface MediaGalleryProps {
  media: readonly PublicMedia[];
  title: string;
  className?: string;
}
