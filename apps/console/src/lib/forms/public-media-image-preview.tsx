import { LinkOutlined, PictureOutlined, UploadOutlined } from "@ant-design/icons";
import { Image } from "antd";
import type { ReactElement, ReactNode } from "react";

interface PreviewProps {
  label: string;
  value: string;
  src: string | undefined;
  invalid: boolean;
  onError: () => void;
  children: ReactNode;
}

const LOCAL_PUBLIC_MEDIA_PREFIX = "/api/v1/public/media/";

function summarizeMediaSource(url: string): { isLocal: boolean; text: string } {
  if (url.startsWith(LOCAL_PUBLIC_MEDIA_PREFIX)) {
    const fileName = url.slice(url.lastIndexOf("/") + 1);
    return { isLocal: true, text: fileName || "已上传图片" };
  }
  try {
    const parsed = new URL(url);
    return { isLocal: false, text: `${parsed.host}${parsed.pathname}` };
  } catch {
    return { isLocal: false, text: url };
  }
}

export function PublicMediaImagePreview({
  label,
  value,
  src,
  invalid,
  onError,
  children,
}: PreviewProps): ReactElement {
  const source = value ? summarizeMediaSource(value) : undefined;
  return (
    <div
      className={
        source
          ? `w-full max-w-[400px] overflow-hidden rounded-lg border bg-[var(--ant-color-bg-container)] ${invalid ? "border-[var(--ant-color-error)]" : "border-[var(--ant-color-border-secondary)]"}`
          : "w-full max-w-[400px]"
      }
    >
      {source && (
        <div className="relative aspect-video w-full overflow-hidden bg-[var(--ant-color-fill-tertiary)]">
          {src ? (
            <Image
              src={src}
              alt={`${label}预览`}
              width="100%"
              height="100%"
              loading="lazy"
              styles={{
                root: { display: "block", width: "100%", height: "100%" },
                image: { width: "100%", height: "100%", objectFit: "cover" },
              }}
              onError={onError}
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-[var(--ant-color-text-secondary)]">
              <PictureOutlined
                className="text-xl text-[var(--ant-color-text-tertiary)]"
                aria-hidden="true"
              />
              <span>暂无法预览，请检查图片地址是否有效</span>
            </div>
          )}
        </div>
      )}
      <div
        className={
          source
            ? "flex items-center justify-between gap-2 border-t border-[var(--ant-color-border-secondary)] px-2.5 py-1.5"
            : undefined
        }
      >
        {source && (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-[var(--ant-color-text-secondary)]">
            {source.isLocal ? (
              <UploadOutlined
                className="shrink-0 text-[var(--ant-color-text-tertiary)]"
                aria-hidden="true"
              />
            ) : (
              <LinkOutlined
                className="shrink-0 text-[var(--ant-color-text-tertiary)]"
                aria-hidden="true"
              />
            )}
            <span className="truncate font-mono" title={value}>
              {source.text}
            </span>
          </div>
        )}
        <div className={source ? "flex shrink-0 items-center gap-1" : undefined}>{children}</div>
      </div>
    </div>
  );
}
