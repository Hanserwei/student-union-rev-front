import { Button } from "@student-union/ui";
import { LoaderCircle, Upload } from "lucide-react";
import { type ReactElement, useContext, useEffect, useRef, useState } from "react";
import {
  type PublicMediaType,
  type PublicMediaUploadResult,
  type PublicMediaUsage,
  publicMediaAccept,
  uploadPublicMedia,
} from "../public-media-upload";
import { PublicMediaUploadContext } from "./public-media-upload-context";

interface UploadButtonProps {
  label: string;
  inputLabel?: string;
  usage: PublicMediaUsage;
  mediaType?: PublicMediaType;
  size?: "default" | "sm";
  variant?: "default" | "outline" | "ghost";
  className?: string;
  onUploaded: (result: PublicMediaUploadResult) => void;
  onError: (error: unknown) => void;
  onPendingChange?: (busy: boolean) => void;
}

/** 通用公开媒体文件上传触发器：封装隐藏文件选择器、防重提交与错误回调。 */
export function PublicMediaUploadButton({
  label,
  inputLabel,
  usage,
  mediaType,
  size = "sm",
  variant = "outline",
  className,
  onUploaded,
  onError,
  onPendingChange,
}: UploadButtonProps): ReactElement {
  const scope = useContext(PublicMediaUploadContext);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeUpload = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => activeUpload.current?.abort(), []);

  async function handleFile(file: File | undefined): Promise<void> {
    if (!file || activeUpload.current || scope?.disabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    activeUpload.current = controller;
    const endUpload = scope?.begin();
    // 移除条目或离开草稿时立即解除保存阻塞，丢弃迟到的上传回执。
    if (endUpload) signal.addEventListener("abort", endUpload, { once: true });
    setBusy(true);
    onPendingChange?.(true);
    onError(undefined);
    try {
      const result = await uploadPublicMedia({
        file,
        usage,
        signal,
        ...(mediaType && { mediaType }),
      });
      if (!signal.aborted) onUploaded(result);
    } catch (failure) {
      if (!signal.aborted) onError(failure);
    } finally {
      activeUpload.current = null;
      if (!signal.aborted) {
        if (endUpload) {
          signal.removeEventListener("abort", endUpload);
          endUpload();
        }
        setBusy(false);
        onPendingChange?.(false);
      }
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={publicMediaAccept(mediaType)}
        aria-label={inputLabel ?? label}
        hidden
        disabled={busy || scope?.disabled}
        onChange={(event) => {
          const picked = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          void handleFile(picked);
        }}
      />
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={busy || scope?.disabled}
        className={className}
        aria-label={inputLabel ? `${busy ? "上传中…" : label}（${inputLabel}）` : undefined}
        aria-busy={busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? (
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Upload className="size-3.5" aria-hidden="true" />
        )}
        {busy ? "上传中…" : label}
      </Button>
    </>
  );
}
