import { DeleteOutlined, LoadingOutlined, PictureOutlined, SwapOutlined } from "@ant-design/icons";
import { safePublicMediaUrl } from "@student-union/domain";
import { Button, Form, Popover } from "antd";
import { type ReactElement, useId, useLayoutEffect, useRef, useState } from "react";
import type {
  PublicMediaType,
  PublicMediaUploadResult,
  PublicMediaUsage,
} from "../public-media-upload";
import { errorText } from "./field-errors";
import { PublicMediaImagePreview } from "./public-media-image-preview";
import { type MediaPickerMode, PublicMediaPickerCard } from "./public-media-picker-card";
import { useSinglePublicMediaUpload } from "./use-single-public-media-upload";

interface PublicMediaImageFieldProps {
  label: string;
  value: string;
  errors: readonly unknown[];
  usage: PublicMediaUsage;
  mediaType?: PublicMediaType | undefined;
  uploadLabel: string;
  uploadInputLabel?: string | undefined;
  placeholder: string;
  className?: string | undefined;
  onChange: (value: string) => void;
  onBlur: () => void;
  onUploaded?: ((result: PublicMediaUploadResult) => void) | undefined;
}

function deriveTriggerLabel(uploadLabel: string): string {
  if (uploadLabel.startsWith("上传") && uploadLabel.length > 2) {
    return `选择${uploadLabel.slice(2)}`;
  }
  return uploadLabel;
}

/**
 * 封面与单图可视化选择器：空态展示触发按钮，点击后弹出选择卡片（本地上传 / 图片链接），
 * 完成后直接替换为 16:9 完整预览图并提供更换与移除操作。
 */
export function PublicMediaImageField({
  label,
  value,
  errors,
  usage,
  mediaType,
  uploadLabel,
  uploadInputLabel,
  placeholder,
  className,
  onChange,
  onBlur,
  onUploaded,
}: PublicMediaImageFieldProps): ReactElement {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [mode, setMode] = useState<MediaPickerMode>("upload");
  const [draftUrl, setDraftUrl] = useState("");
  const [linkError, setLinkError] = useState<string>();
  const [failedSrc, setFailedSrc] = useState<string>();

  const upload = useSinglePublicMediaUpload({
    usage,
    mediaType,
    onSuccess: (result) => {
      setFailedSrc(undefined);
      if (onUploaded) onUploaded(result);
      else onChange(result.url);
      onBlur();
      closePicker();
    },
  });

  const issue = errorText(errors);
  const trimmed = value.trim();
  const previewSrc = safePublicMediaUrl(trimmed);
  const triggerLabel = deriveTriggerLabel(uploadLabel);
  const hasImage = trimmed !== "";

  function closePicker(): void {
    returnFocus.current = true;
    setPopoverOpen(false);
  }

  useLayoutEffect(() => {
    // 上传成功和移除图片都会改变入口的呈现，待表单提交本次渲染且按钮可用后再还原焦点。
    if (!popoverOpen && returnFocus.current && !upload.disabled) {
      returnFocus.current = false;
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, [popoverOpen, upload.disabled, hasImage]);

  function handleOpenChange(nextOpen: boolean): void {
    // 上传进行中禁止误触关闭弹层，避免丢失进度反馈或错误提示。
    if (!nextOpen && upload.uploading) return;
    if (nextOpen) {
      if (upload.disabled) return;
      setMode(trimmed.startsWith("https://") ? "link" : "upload");
      setDraftUrl(trimmed);
      setLinkError(undefined);
      upload.clearError();
    }
    setPopoverOpen(nextOpen);
  }

  function handleConfirmLink(): void {
    const next = draftUrl.trim();
    if (next && !safePublicMediaUrl(next)) {
      setLinkError("请输入以 https:// 或 /api/v1/public/media/ 开头的有效图片地址");
      return;
    }
    setFailedSrc(undefined);
    setLinkError(undefined);
    onChange(next);
    onBlur();
    closePicker();
  }

  const pickerCard = (
    <PublicMediaPickerCard
      id={`${id}-picker`}
      open={popoverOpen}
      label={label}
      uploadInputLabel={uploadInputLabel}
      mediaType={mediaType}
      placeholder={placeholder}
      mode={mode}
      draftUrl={draftUrl}
      linkError={linkError}
      uploading={upload.uploading}
      disabled={upload.disabled}
      uploadError={upload.error}
      onModeChange={(nextMode) => {
        setMode(nextMode);
        setLinkError(undefined);
        upload.clearError();
      }}
      onDraftUrlChange={(nextUrl) => {
        setDraftUrl(nextUrl);
        if (linkError) setLinkError(undefined);
      }}
      onSelectFile={(file) => void upload.uploadFile(file)}
      onConfirmLink={handleConfirmLink}
      onCancel={() => {
        if (!upload.uploading) closePicker();
      }}
    />
  );

  return (
    <div className={`grid min-w-0 content-start gap-2 ${className ?? ""}`.trim()}>
      <Form.Item
        layout="vertical"
        label={label}
        htmlFor={id}
        className="mb-0! min-w-0"
        validateStatus={issue ? "error" : ""}
        {...(issue ? { help: <span id={`${id}-error`}>{issue}</span> } : {})}
      >
        <PublicMediaImagePreview
          label={label}
          value={trimmed}
          src={previewSrc === failedSrc ? undefined : previewSrc}
          invalid={Boolean(issue)}
          onError={() => setFailedSrc(previewSrc)}
        >
          <Popover
            open={popoverOpen}
            trigger="click"
            placement={hasImage ? "bottomRight" : "bottomLeft"}
            destroyOnHidden
            content={pickerCard}
            onOpenChange={handleOpenChange}
          >
            <Button
              ref={triggerRef}
              id={id}
              htmlType="button"
              type={hasImage ? "default" : "dashed"}
              size={hasImage ? "small" : "middle"}
              block={!hasImage}
              danger={!hasImage && Boolean(issue)}
              icon={
                upload.uploading ? (
                  <LoadingOutlined spin aria-hidden="true" />
                ) : hasImage ? (
                  <SwapOutlined aria-hidden="true" />
                ) : (
                  <PictureOutlined aria-hidden="true" />
                )
              }
              disabled={upload.disabled}
              autoInsertSpace={false}
              aria-label={hasImage ? `更换${label}` : label}
              aria-expanded={popoverOpen}
              aria-haspopup="dialog"
              {...(popoverOpen ? { "aria-controls": `${id}-picker` } : {})}
              aria-invalid={Boolean(issue)}
              {...(issue ? { "aria-describedby": `${id}-error` } : {})}
            >
              {upload.uploading ? "上传中…" : hasImage ? "更换" : triggerLabel}
            </Button>
          </Popover>
          {hasImage && (
            <Button
              htmlType="button"
              size="small"
              type="text"
              danger
              icon={<DeleteOutlined aria-hidden="true" />}
              disabled={upload.disabled}
              aria-label={`移除${label}`}
              onClick={() => {
                setFailedSrc(undefined);
                upload.clearError();
                onChange("");
                onBlur();
                closePicker();
              }}
            />
          )}
        </PublicMediaImagePreview>
      </Form.Item>
    </div>
  );
}
