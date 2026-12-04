import { UserRound } from "lucide-react";
import { type ReactElement, useState } from "react";
import { safeHttps } from "./links";

const uploadedAvatar =
  /^\/api\/v1\/public\/avatars\/[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/;

export function PublicAvatar({
  src,
  size = "size-9",
  label,
}: {
  src?: string | null | undefined;
  size?: string;
  label?: string;
}): ReactElement {
  // 上传回执只允许公开头像的固定路径，其余图片沿用外部 HTTPS 地址规则。
  const url = src && uploadedAvatar.test(src) && src === src.trim() ? src : safeHttps(src);
  const [failed, setFailed] = useState<string>();
  return (
    <span
      aria-hidden={label ? undefined : true}
      className={`grid ${size} shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground`}
    >
      {url && url !== failed ? (
        <img
          alt={label ?? ""}
          src={url}
          loading="lazy"
          onError={() => setFailed(url)}
          className="size-full object-cover"
        />
      ) : (
        <>
          <UserRound aria-hidden size={17} />
          {label && <span className="sr-only">暂无头像</span>}
        </>
      )}
    </span>
  );
}
