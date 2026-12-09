import type { components } from "@student-union/api-client";
import { adminClient } from "../../../lib/clients";

const images = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const videos = ["video/mp4", "video/webm"];
export const imageAccept = images.join(",");
export const mediaAccept = [...images, ...videos].join(",");
const mib = 1024 * 1024;
export function mediaError(file: File, thumbnail = false): string | undefined {
  if (!file.size) return "文件为空，请重新选择。";
  if (images.includes(file.type)) return file.size > 10 * mib ? "图片不能超过 10 MB。" : undefined;
  if (!thumbnail && videos.includes(file.type))
    return file.size > 50 * mib ? "视频不能超过 50 MB。" : undefined;
  return thumbnail
    ? "缩略图须为 JPEG、PNG、WebP 或 GIF。"
    : "支持 JPEG、PNG、WebP、GIF、MP4 和 WebM。";
}
export async function uploadShot(
  listingId: string,
  cityCode: string,
  expectedVersion: number,
  file: File,
  thumbnail: File | null,
): Promise<components["schemas"]["RealShotCreated"]> {
  const error = mediaError(file) || (thumbnail && mediaError(thumbnail, true));
  if (error) throw new Error(error);
  const body = {
    cityCode,
    expectedVersion,
    file: file.name,
    mediaType: videos.includes(file.type) ? ("VIDEO" as const) : ("IMAGE" as const),
    ...(thumbnail && { thumbnail: thumbnail.name }),
  };
  const { data } = await adminClient.fetch.POST("/api/v1/admin/listings/{listingId}/real-shots", {
    params: { path: { listingId } },
    body,
    // binary 在契约中映射为 string；实际请求交给浏览器写入原始文件和 multipart boundary。
    bodySerializer: () => {
      const parts = new FormData();
      parts.set("file", file);
      if (thumbnail) parts.set("thumbnail", thumbnail);
      parts.set("cityCode", cityCode);
      parts.set("expectedVersion", String(expectedVersion));
      parts.set("mediaType", body.mediaType);
      return parts;
    },
  });
  if (!data) throw new Error("未收到上传回执，请刷新档案。");
  return data;
}
export async function reorderShots(
  listingId: string,
  cityCode: string,
  expectedVersion: number,
  orderedMediaIds: string[],
): Promise<components["schemas"]["ListingChangeResult"]> {
  const { data } = await adminClient.fetch.PATCH(
    "/api/v1/admin/listings/{listingId}/real-shots/order",
    {
      params: { path: { listingId }, query: { cityCode: cityCode || null } },
      body: { cityCode: cityCode || null, expectedVersion, orderedMediaIds },
    },
  );
  if (!data) throw new Error("未收到排序回执，请刷新档案。");
  return data;
}
export async function deleteShot(
  listingId: string,
  cityCode: string,
  expectedVersion: number,
  mediaId: string,
): Promise<components["schemas"]["ListingChangeResult"]> {
  const { data } = await adminClient.fetch.DELETE(
    "/api/v1/admin/listings/{listingId}/real-shots/{mediaId}",
    { params: { path: { listingId, mediaId }, query: { cityCode, expectedVersion } } },
  );
  if (!data) throw new Error("未收到删除回执，请刷新档案。");
  return data;
}

/** 批量删除已选会员实拍（单次提交档案版本与媒体 ID 列表，删除后已有核验结论将失效）。 */
export async function batchDeleteShots(
  listingId: string,
  cityCode: string,
  expectedVersion: number,
  mediaIds: string[],
): Promise<components["schemas"]["ListingChangeResult"]> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/listings/{listingId}/real-shots/batch-delete",
    {
      params: { path: { listingId } },
      body: {
        cityCode: cityCode || null,
        expectedVersion,
        mediaIds,
      },
    },
  );
  if (!data) throw new Error("未收到批量删除回执，请刷新档案。");
  return data;
}
