import { LoadingOutlined, UploadOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { type ReactElement, useContext, useEffect, useRef, useState } from "react";
import {
  type PublicMediaType,
  type PublicMediaUploadResult,
  type PublicMediaUsage,
  publicMediaAccept,
  uploadPublicMedia,
} from "../public-media-upload";
import { PublicMediaUploadContext } from "./public-media-upload-context";

interface UploadButtonOptions {
  label: string;
  inputLabel?: string;
  usage: PublicMediaUsage;
  mediaType?: PublicMediaType;
  size?: "default" | "sm";
  variant?: "default" | "outline" | "ghost";
  className?: string;
  onUploaded: (result: PublicMediaUploadResult) => void;
  onPendingChange?: (busy: boolean) => void;
}

type UploadButtonProps = UploadButtonOptions &
  (
    | { multiple?: false; onError: (error: unknown) => void }
    | { multiple: true; onBatchErrors: (errors: readonly unknown[]) => void }
  );

/** 封面和单项替换只选一个文件，追加媒体的入口可以逐个处理一批文件。 */
export function PublicMediaUploadButton(props: UploadButtonProps): ReactElement {
  const {
    label,
    inputLabel,
    usage,
    mediaType,
    size = "sm",
    variant = "outline",
    className,
    onUploaded,
    onPendingChange,
    multiple,
  } = props;
  const scope = useContext(PublicMediaUploadContext);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeUpload = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number }>();

  useEffect(() => () => activeUpload.current?.abort(), []);

  async function uploadFiles(files: readonly File[]): Promise<void> {
    if (!files.length || activeUpload.current || scope?.disabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    activeUpload.current = controller;
    const endUpload = scope?.begin();
    // 移除条目或离开草稿时立即解除保存阻塞，丢弃迟到的上传回执。
    if (endUpload) signal.addEventListener("abort", endUpload, { once: true });
    onPendingChange?.(true);
    if (props.multiple) props.onBatchErrors([]);
    else props.onError(undefined);
    const errors: unknown[] = [];
    try {
      // 一次只发送一个文件，使相册顺序与选择顺序一致，并避免多个大视频同时占用带宽。
      for (const [index, file] of files.entries()) {
        if (signal.aborted) return;
        setProgress({ current: index + 1, total: files.length });
        try {
          const result = await uploadPublicMedia({
            file,
            usage,
            signal,
            ...(mediaType && { mediaType }),
          });
          if (!signal.aborted) onUploaded(result);
        } catch (error) {
          if (signal.aborted) return;
          if (props.multiple) errors.push(error);
          else props.onError(error);
        }
      }
      if (!signal.aborted && props.multiple && errors.length > 0) props.onBatchErrors(errors);
    } finally {
      activeUpload.current = null;
      if (!signal.aborted) {
        if (endUpload) {
          signal.removeEventListener("abort", endUpload);
          endUpload();
        }
        setProgress(undefined);
        onPendingChange?.(false);
      }
    }
  }

  const busy = Boolean(progress);
  const disabled = Boolean(busy || scope?.disabled);
  const buttonLabel = progress
    ? multiple
      ? `上传中 ${progress.current} / ${progress.total}`
      : "上传中…"
    : label;
  const buttonType = variant === "default" ? "primary" : variant === "ghost" ? "text" : "default";
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={publicMediaAccept(mediaType)}
        multiple={multiple}
        aria-label={inputLabel ?? label}
        hidden
        disabled={disabled}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          void uploadFiles(multiple ? files : files.slice(0, 1));
        }}
      />
      <Button
        htmlType="button"
        type={buttonType}
        size={size === "sm" ? "small" : "middle"}
        icon={
          busy ? <LoadingOutlined spin aria-hidden="true" /> : <UploadOutlined aria-hidden="true" />
        }
        disabled={disabled}
        {...(className !== undefined ? { className } : {})}
        {...(inputLabel ? { "aria-label": `${buttonLabel}（${inputLabel}）` } : {})}
        aria-busy={busy}
        onClick={() => inputRef.current?.click()}
      >
        {buttonLabel}
      </Button>
    </>
  );
}
