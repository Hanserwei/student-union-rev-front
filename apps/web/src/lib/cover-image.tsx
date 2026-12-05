import { safePublicMediaUrl } from "@student-union/domain";
import { Images } from "lucide-react";
import { type ReactElement, useState } from "react";

export function CoverImage({
  src,
  className,
}: {
  src?: string | null | undefined;
  className: string;
}): ReactElement {
  const url = safePublicMediaUrl(src);
  const [failed, setFailed] = useState<string>();
  return (
    <div
      aria-hidden
      className={`relative grid shrink-0 place-items-center overflow-hidden bg-muted text-muted-foreground ${className}`}
    >
      <Images className="size-5" strokeWidth={1.5} />
      {url && failed !== url && (
        <img
          alt=""
          loading="lazy"
          src={url}
          onError={() => setFailed(url)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  );
}
