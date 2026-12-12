import { safePublicMediaUrl } from "@student-union/domain";
import { Images } from "lucide-react";
import { type ReactElement, type ReactNode, useState } from "react";

const backdrops = {
  neutral: "from-surface-subtle to-secondary text-muted-foreground",
  rose: "from-primary-soft to-surface-subtle text-primary-soft-foreground",
  amber: "from-warning-soft to-surface-subtle text-warning-soft-foreground",
  jade: "from-success-soft to-surface-subtle text-success-soft-foreground",
} as const;

interface CoverImageProps {
  src?: string | null | undefined;
  className: string;
  backdrop?: keyof typeof backdrops;
  fallback?: ReactNode;
}

export function CoverImage({ src, className, backdrop, fallback }: CoverImageProps): ReactElement {
  const url = safePublicMediaUrl(src);
  const [failed, setFailed] = useState<string>();
  const showImage = url && failed !== url && !/\.(mp4|webm|mov)(?:[?#]|$)/i.test(url);
  return (
    <div
      aria-hidden
      className={`relative grid shrink-0 place-items-center overflow-hidden bg-muted text-muted-foreground ${className}`}
    >
      {showImage ? (
        <img
          alt=""
          loading="lazy"
          decoding="async"
          src={url}
          onError={() => setFailed(url)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : fallback ? (
        fallback
      ) : backdrop ? (
        <div
          className={`absolute inset-0 grid place-items-center bg-linear-to-br ${backdrops[backdrop]}`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full fill-current"
          >
            <path opacity=".08" d="M0 124Q38 85 115 140T240 112V240H0Z" />
            <path opacity=".12" d="M0 163C88 194 136 74 240 94V240H0Z" />
            <path opacity=".14" d="M0 174Q66 144 136 182T240 170V240H0Z" />
          </svg>
          <Images className="relative size-7 opacity-65" strokeWidth={1.4} />
        </div>
      ) : (
        <Images className="size-5" strokeWidth={1.5} />
      )}
    </div>
  );
}
