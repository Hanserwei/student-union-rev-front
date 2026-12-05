import { PictureOutlined } from "@ant-design/icons";
import { safePublicMediaUrl } from "@student-union/domain";
import { Form, Image, Input, Space, Typography } from "antd";
import { type ReactElement, useId, useState } from "react";
import { ProblemNotice } from "../problem-notice";
import type {
  PublicMediaType,
  PublicMediaUploadResult,
  PublicMediaUsage,
} from "../public-media-upload";
import { errorText } from "./field-errors";
import { PublicMediaUploadButton } from "./public-media-upload-button";

interface PublicMediaInputProps {
  label: string;
  name: string;
  value: string;
  errors: readonly unknown[];
  usage: PublicMediaUsage;
  mediaType?: PublicMediaType;
  /** 是否在输入框下方实时预览已填写或刚上传的图片，默认为图片类型开启；已有独立左侧缩略图的条目可设为 false。 */
  preview?: boolean;
  uploadLabel?: string;
  uploadInputLabel?: string;
  placeholder?: string;
  className?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  onUploaded?: (result: PublicMediaUploadResult) => void;
}

/**
 * 默认将上传回执写入地址字段。动态条目可通过 onUploaded 根据记录标识回填多个字段。
 */
export function PublicMediaInput({
  label,
  name,
  value,
  errors,
  usage,
  mediaType,
  preview,
  uploadLabel = "上传图片",
  uploadInputLabel,
  placeholder = "https://... 或点击上传",
  className,
  onChange,
  onBlur,
  onUploaded,
}: PublicMediaInputProps): ReactElement {
  const id = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<unknown>();
  const [failedSrc, setFailedSrc] = useState<string>();
  const issue = errorText(errors);
  const showPreview = preview ?? mediaType === "IMAGE";
  const trimmed = value.trim();
  const previewSrc = showPreview ? safePublicMediaUrl(trimmed) : undefined;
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
        <Space.Compact className="w-full">
          <Input
            id={id}
            name={name}
            type="text"
            inputMode="url"
            value={value}
            disabled={uploading}
            placeholder={placeholder}
            status={issue ? "error" : ""}
            aria-invalid={Boolean(issue)}
            {...(issue ? { "aria-describedby": `${id}-error` } : {})}
            onBlur={onBlur}
            onChange={(event) => onChange(event.target.value)}
          />
          <PublicMediaUploadButton
            label={uploadLabel}
            inputLabel={uploadInputLabel ?? `${label}文件上传`}
            usage={usage}
            {...(mediaType && { mediaType })}
            size="default"
            onPendingChange={setUploading}
            onError={setUploadError}
            onUploaded={(result) => {
              if (onUploaded) onUploaded(result);
              else onChange(result.url);
            }}
          />
        </Space.Compact>
      </Form.Item>
      {showPreview && trimmed !== "" && (
        <div className="flex items-center gap-2.5 rounded-md border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] p-1.5">
          {previewSrc && failedSrc !== previewSrc ? (
            <>
              <div className="h-12 w-16 shrink-0 overflow-hidden rounded border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-tertiary)]">
                <Image
                  src={previewSrc}
                  alt={`${label}预览`}
                  width={64}
                  height={48}
                  loading="lazy"
                  className="size-full object-cover"
                  onError={() => setFailedSrc(previewSrc)}
                />
              </div>
              <Typography.Text type="secondary" className="text-xs">
                点击图片可放大预览
              </Typography.Text>
            </>
          ) : (
            <Space size={6} className="px-1 py-1 text-xs text-[var(--ant-color-text-secondary)]">
              <PictureOutlined aria-hidden="true" />
              <span>暂无法预览，请检查图片地址是否有效</span>
            </Space>
          )}
        </div>
      )}
      {Boolean(uploadError) && <ProblemNotice error={uploadError} />}
    </div>
  );
}
