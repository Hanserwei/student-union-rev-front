import { FieldError, Input, Label } from "@student-union/ui";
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
  uploadLabel = "上传图片",
  uploadInputLabel,
  placeholder = "https://... 或点击右侧上传",
  className,
  onChange,
  onBlur,
  onUploaded,
}: PublicMediaInputProps): ReactElement {
  const id = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<unknown>();
  const issue = errorText(errors);
  return (
    <div className={`grid min-w-0 content-start gap-1 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      <div className="flex min-w-0 items-center gap-2">
        <Input
          id={id}
          name={name}
          type="text"
          inputMode="url"
          value={value}
          disabled={uploading}
          placeholder={placeholder}
          aria-invalid={Boolean(issue)}
          aria-describedby={issue ? `${id}-error` : undefined}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value)}
        />
        <PublicMediaUploadButton
          label={uploadLabel}
          inputLabel={uploadInputLabel ?? `${label}文件上传`}
          usage={usage}
          {...(mediaType && { mediaType })}
          size="default"
          className="px-3 text-xs"
          onPendingChange={setUploading}
          onError={setUploadError}
          onUploaded={(result) => {
            if (onUploaded) onUploaded(result);
            else onChange(result.url);
          }}
        />
      </div>
      <FieldError id={`${id}-error`}>{issue}</FieldError>
      {Boolean(uploadError) && <ProblemNotice error={uploadError} />}
    </div>
  );
}
