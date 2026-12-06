import {
  CloudUploadOutlined,
  LinkOutlined,
  LoadingOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { Button, Input, type InputRef, Segmented, Typography } from "antd";
import { type ReactElement, useLayoutEffect, useRef, useState } from "react";
import { ProblemNotice } from "../problem-notice";
import { type PublicMediaType, publicMediaAccept } from "../public-media-upload";

export type MediaPickerMode = "upload" | "link";

interface PublicMediaPickerCardProps {
  id: string;
  open: boolean;
  label: string;
  uploadInputLabel?: string | undefined;
  mediaType?: PublicMediaType | undefined;
  placeholder: string;
  mode: MediaPickerMode;
  draftUrl: string;
  linkError?: string | undefined;
  uploading: boolean;
  disabled: boolean;
  uploadError?: unknown;
  onModeChange: (mode: MediaPickerMode) => void;
  onDraftUrlChange: (url: string) => void;
  onSelectFile: (file: File) => void;
  onConfirmLink: () => void;
  onCancel: () => void;
}

/**
 * 封面与单图字段的弹出选择卡片：支持在“本地上传”和“图片链接”两种来源间切换。
 */
export function PublicMediaPickerCard({
  id,
  open,
  label,
  uploadInputLabel,
  mediaType,
  placeholder,
  mode,
  draftUrl,
  linkError,
  uploading,
  disabled,
  uploadError,
  onModeChange,
  onDraftUrlChange,
  onSelectFile,
  onConfirmLink,
  onCancel,
}: PublicMediaPickerCardProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const linkInputRef = useRef<InputRef>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    // Popover 通过 portal 展现。打开时进入面板，编辑已有外链时直接进入输入框。
    if (!open || !panel || panel.contains(document.activeElement)) return;
    if (mode === "link") linkInputRef.current?.focus({ preventScroll: true });
    else panel.focus({ preventScroll: true });
  }, [open, mode]);

  return (
    <div
      id={id}
      ref={panelRef}
      role="dialog"
      tabIndex={-1}
      aria-label={`选择${label}`}
      className="grid w-[312px] gap-3 sm:w-[336px]"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <Segmented
        block
        name={`${id}-source`}
        aria-label="图片来源"
        disabled={uploading}
        value={mode}
        onChange={(next) => {
          if (next === "upload" || next === "link") onModeChange(next);
        }}
        options={[
          { label: "本地上传", value: "upload", icon: <UploadOutlined aria-hidden="true" /> },
          { label: "图片链接", value: "link", icon: <LinkOutlined aria-hidden="true" /> },
        ]}
      />
      {mode === "upload" ? (
        <div className="grid gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={publicMediaAccept(mediaType)}
            aria-label={uploadInputLabel ?? `${label}文件上传`}
            hidden
            disabled={disabled || uploading}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) onSelectFile(file);
            }}
          />
          <button
            type="button"
            disabled={disabled || uploading}
            aria-busy={uploading}
            className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-6 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              dragging
                ? "border-[var(--ant-color-primary)] bg-[var(--ant-color-primary-bg)]"
                : "border-[var(--ant-color-border)] bg-[var(--ant-color-fill-quaternary)] hover:border-[var(--ant-color-primary)] hover:bg-[var(--ant-color-primary-bg)]"
            }`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              if (disabled || uploading) return;
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              if (disabled || uploading) return;
              const file = event.dataTransfer.files[0];
              if (file) onSelectFile(file);
            }}
          >
            {uploading ? (
              <LoadingOutlined
                spin
                className="text-2xl text-[var(--ant-color-primary)]"
                aria-hidden="true"
              />
            ) : (
              <CloudUploadOutlined
                className="text-2xl text-[var(--ant-color-primary)]"
                aria-hidden="true"
              />
            )}
            <span className="text-sm font-medium text-[var(--ant-color-text)]">
              {uploading ? "正在上传图片…" : "点击或拖拽图片到此上传"}
            </span>
            <span className="text-xs text-[var(--ant-color-text-tertiary)]">
              支持 JPEG、PNG、WebP、GIF，不超过 10 MB
            </span>
          </button>
          {Boolean(uploadError) && <ProblemNotice error={uploadError} />}
        </div>
      ) : (
        <div className="grid gap-2">
          <Input
            ref={linkInputRef}
            aria-label={`${label}图片链接`}
            type="text"
            inputMode="url"
            allowClear
            value={draftUrl}
            disabled={disabled}
            status={linkError ? "error" : ""}
            placeholder={placeholder}
            onChange={(event) => onDraftUrlChange(event.target.value)}
            onPressEnter={(event) => {
              event.preventDefault();
              onConfirmLink();
            }}
          />
          {linkError ? (
            <Typography.Text type="danger" className="text-xs">
              {linkError}
            </Typography.Text>
          ) : (
            <Typography.Text type="secondary" className="text-xs">
              请输入 https:// 外链或 /api/v1/public/media/ 同源地址
            </Typography.Text>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button size="small" htmlType="button" autoInsertSpace={false} onClick={onCancel}>
              取消
            </Button>
            <Button
              size="small"
              type="primary"
              htmlType="button"
              autoInsertSpace={false}
              disabled={disabled}
              onClick={onConfirmLink}
            >
              确定
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
