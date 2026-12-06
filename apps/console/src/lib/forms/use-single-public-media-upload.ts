import { useContext, useEffect, useRef, useState } from "react";
import {
  type PublicMediaType,
  type PublicMediaUploadResult,
  type PublicMediaUsage,
  uploadPublicMedia,
} from "../public-media-upload";
import { PublicMediaUploadContext } from "./public-media-upload-context";

interface UseSinglePublicMediaUploadOptions {
  usage: PublicMediaUsage;
  mediaType?: PublicMediaType | undefined;
  onSuccess: (result: PublicMediaUploadResult) => void;
}

interface SinglePublicMediaUploadState {
  uploading: boolean;
  disabled: boolean;
  error: unknown;
  clearError: () => void;
  uploadFile: (file: File) => Promise<void>;
}

/**
 * 单文件公开媒体上传 Hook：统一接入表单级上传锁（PublicMediaUploadContext）与组件卸载中止清理。
 */
export function useSinglePublicMediaUpload({
  usage,
  mediaType,
  onSuccess,
}: UseSinglePublicMediaUploadOptions): SinglePublicMediaUploadState {
  const scope = useContext(PublicMediaUploadContext);
  const activeUpload = useRef<AbortController | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<unknown>();

  useEffect(() => () => activeUpload.current?.abort(), []);

  async function uploadFile(file: File): Promise<void> {
    if (activeUpload.current || scope?.disabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    activeUpload.current = controller;
    const endUpload = scope?.begin();
    // 卸载字段或离开草稿时立即释放保存阻塞，丢弃迟到的上传回执。
    if (endUpload) signal.addEventListener("abort", endUpload, { once: true });
    setUploading(true);
    setError(undefined);
    try {
      const result = await uploadPublicMedia({
        file,
        usage,
        signal,
        ...(mediaType && { mediaType }),
      });
      if (!signal.aborted) onSuccess(result);
    } catch (uploadError) {
      if (!signal.aborted) setError(uploadError);
    } finally {
      activeUpload.current = null;
      if (!signal.aborted) {
        if (endUpload) {
          signal.removeEventListener("abort", endUpload);
          endUpload();
        }
        setUploading(false);
      }
    }
  }

  return {
    uploading,
    disabled: Boolean(uploading || scope?.disabled),
    error,
    clearError: () => setError(undefined),
    uploadFile,
  };
}
