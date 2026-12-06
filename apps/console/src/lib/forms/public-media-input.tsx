import { Form, Input, Space } from "antd";
import { type ReactElement, useId, useState } from "react";
import { ProblemNotice } from "../problem-notice";
import type {
  PublicMediaType,
  PublicMediaUploadResult,
  PublicMediaUsage,
} from "../public-media-upload";
import { errorText } from "./field-errors";
import { PublicMediaImageField } from "./public-media-image-field";
import { PublicMediaUploadButton } from "./public-media-upload-button";

interface PublicMediaInputProps {
  label: string;
  name: string;
  value: string;
  errors: readonly unknown[];
  usage: PublicMediaUsage;
  mediaType?: PublicMediaType;
  /** 是否以可视化预览卡 + 弹出选择卡渲染，默认为图片类型开启；已有独立左侧缩略图的列表条目可设为 false。 */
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
 * 公开媒体字段入口：
 * - 单图/封面字段（`preview` 开启）采用按钮触发弹出卡片（本地上传 / 图片链接）并在完成后展示 16:9 预览图；
 * - 列表内多字段条目（`preview={false}`）保持紧凑输入框 + 直传按钮布局，与左侧独立缩略图配合。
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
  placeholder = "https://... 或 /api/v1/public/media/...",
  className,
  onChange,
  onBlur,
  onUploaded,
}: PublicMediaInputProps): ReactElement {
  const id = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<unknown>();
  const showPreview = preview ?? mediaType === "IMAGE";

  if (showPreview) {
    return (
      <PublicMediaImageField
        label={label}
        value={value}
        errors={errors}
        usage={usage}
        mediaType={mediaType}
        uploadLabel={uploadLabel}
        uploadInputLabel={uploadInputLabel}
        placeholder={placeholder}
        className={className}
        onChange={onChange}
        onBlur={onBlur}
        onUploaded={onUploaded}
      />
    );
  }

  const issue = errorText(errors);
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
      {Boolean(uploadError) && <ProblemNotice error={uploadError} />}
    </div>
  );
}
