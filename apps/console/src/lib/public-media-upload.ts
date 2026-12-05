import type { components, paths } from "@student-union/api-client";
import { safePublicMediaUrl } from "@student-union/domain";
import { adminClient } from "./clients";

type UploadBody =
  paths["/api/v1/admin/media/public"]["post"]["requestBody"]["content"]["multipart/form-data"];
type UploadReceipt = components["schemas"]["PublicMediaUploadResult"];
export type PublicMediaType = UploadBody["mediaType"];
export type PublicMediaUsage = NonNullable<UploadBody["usage"]>;
export type PublicMediaUploadResult = UploadReceipt &
  Required<Pick<UploadReceipt, "url" | "mediaType">>;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
const VIDEO_TYPES = ["video/mp4", "video/webm"] as const;
const MIB = 1024 * 1024;
const IMAGE_MAX_BYTES = 10 * MIB;
const VIDEO_MAX_BYTES = 50 * MIB;

/** 文件选择器按字段要求筛选资源，上传前仍需验证 MIME 与体积。 */
export function publicMediaAccept(mediaType?: PublicMediaType): string {
  if (mediaType === "IMAGE") return IMAGE_TYPES.join(",");
  if (mediaType === "VIDEO") return VIDEO_TYPES.join(",");
  return [...IMAGE_TYPES, ...VIDEO_TYPES].join(",");
}

/** 根据浏览器上报的 MIME 类型识别图片或视频；最终容器合法性仍由服务端魔数签名校验。 */
function detectPublicMediaType(file: File): PublicMediaType | undefined {
  if ((IMAGE_TYPES as readonly string[]).includes(file.type)) return "IMAGE";
  if ((VIDEO_TYPES as readonly string[]).includes(file.type)) return "VIDEO";
  return undefined;
}

/** 客户端预检公开媒体文件体积与类型，避免超限或明显不兼容文件白耗带宽。 */
function publicMediaFileError(file: File, expectedType?: PublicMediaType): string | undefined {
  if (!file.size) return "文件为空，请重新选择。";
  const detected = detectPublicMediaType(file);
  if (!detected) {
    return expectedType === "IMAGE"
      ? "图片仅支持 JPEG、PNG、WebP 或 GIF。"
      : expectedType === "VIDEO"
        ? "视频仅支持 MP4 或 WebM。"
        : "仅支持 JPEG、PNG、WebP、GIF、MP4 和 WebM。";
  }
  if (expectedType && detected !== expectedType) {
    return expectedType === "IMAGE"
      ? "当前位置仅支持上传图片（JPEG、PNG、WebP、GIF）。"
      : "当前位置仅支持上传视频（MP4、WebM）。";
  }
  if (detected === "IMAGE" && file.size > IMAGE_MAX_BYTES) return "图片不能超过 10 MB。";
  if (detected === "VIDEO" && file.size > VIDEO_MAX_BYTES) return "视频不能超过 50 MB。";
  return undefined;
}

/**
 * 调用管理端公开媒体上传接口（无 X-City-Code，自动走会话与 SPA CSRF），
 * 返回可回填到公开媒体或封面字段的绝对 HTTPS 或同源 `/api/v1/public/media/...` 路径。
 */
export async function uploadPublicMedia(params: {
  file: File;
  thumbnail?: File | null;
  mediaType?: PublicMediaType;
  usage: PublicMediaUsage;
  signal?: AbortSignal;
}): Promise<PublicMediaUploadResult> {
  const { file, thumbnail, usage, signal } = params;
  const mediaType = params.mediaType ?? detectPublicMediaType(file);
  const fileIssue = publicMediaFileError(file, mediaType);
  if (fileIssue || !mediaType) throw new Error(fileIssue ?? "不支持的文件格式。");
  if (thumbnail) {
    const thumbIssue = publicMediaFileError(thumbnail, "IMAGE");
    if (thumbIssue) throw new Error(thumbIssue);
  }
  const body = {
    file: file.name,
    mediaType,
    usage,
    ...(thumbnail && { thumbnail: thumbnail.name }),
  };
  const { data } = await adminClient.fetch.POST("/api/v1/admin/media/public", {
    body,
    ...(signal && { signal }),
    // OpenAPI binary 字段在类型层映射为 string；由浏览器写入真实文件与 multipart 边界。
    bodySerializer: () => {
      const formData = new FormData();
      formData.set("file", file);
      if (thumbnail) formData.set("thumbnail", thumbnail);
      formData.set("mediaType", mediaType);
      formData.set("usage", usage);
      return formData;
    },
  });
  const url = typeof data?.url === "string" ? safePublicMediaUrl(data.url) : undefined;
  if (!data || !url) throw new Error("未收到有效的公开媒体地址，请稍后重试。");
  return { ...data, url, mediaType };
}
