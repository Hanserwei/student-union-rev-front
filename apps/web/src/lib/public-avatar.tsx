import { UserRound } from "lucide-react";
import { type ReactElement, useState } from "react";
import { safeHttps } from "./links";

export function PublicAvatar({ src }: { src?: string | null | undefined }): ReactElement {
  const url = safeHttps(src);
  const [failed, setFailed] = useState<string>();
  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground"
    >
      {url && url !== failed ? (
        <img
          alt=""
          src={url}
          loading="lazy"
          onError={() => setFailed(url)}
          className="size-full object-cover"
        />
      ) : (
        <UserRound size={17} />
      )}
    </span>
  );
}
