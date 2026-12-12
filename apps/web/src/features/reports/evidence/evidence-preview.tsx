import { Button } from "@student-union/ui";
import { CircleAlert, CircleCheck, ImageOff, LoaderCircle, X } from "lucide-react";
import { type ReactElement, useState } from "react";
import type { EvidenceItem } from "./evidence-item";

const statuses = {
  ready: {
    label: "已上传",
    icon: CircleCheck,
    tone: "bg-success-soft text-success-soft-foreground",
  },
  uploading: { label: "正在上传", icon: LoaderCircle, tone: "bg-card text-foreground" },
  failed: {
    label: "上传失败",
    icon: CircleAlert,
    tone: "bg-destructive-soft text-destructive-soft-foreground",
  },
} as const;

export function EvidencePreview({
  item,
  number,
  onRemove,
}: {
  item: EvidenceItem;
  number: number;
  onRemove: () => void;
}): ReactElement {
  const [broken, setBroken] = useState(false);
  const { label, icon: Icon, tone } = statuses[item.status];
  return (
    <li className="min-w-0">
      <div className="relative grid aspect-square place-items-center overflow-hidden rounded-xl bg-muted">
        {broken ? (
          <ImageOff size={20} aria-label="无法预览图片" className="text-muted-foreground" />
        ) : (
          <img
            src={item.preview}
            alt={`凭证 ${number} 预览`}
            className="absolute inset-0 size-full object-cover"
            onError={() => setBroken(true)}
          />
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-0 right-0 min-h-11 min-w-11 hover:bg-transparent focus-visible:-outline-offset-2 active:bg-transparent"
          aria-label={`删除凭证 ${number}`}
          onClick={onRemove}
        >
          <X
            aria-hidden
            className="size-7 rounded-full bg-media-scrim/75 p-1.5 text-media-scrim-foreground backdrop-blur-md"
          />
        </Button>
        <span
          role="status"
          className={`absolute bottom-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium leading-none ${tone}`}
        >
          <Icon
            aria-hidden
            size={13}
            className={item.status === "uploading" ? "motion-safe:animate-spin" : ""}
          />
          {label}
        </span>
      </div>
      <p className="mt-1.5 flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
        <span className="shrink-0 font-medium tabular-nums">{number}.</span>
        <span className="truncate">{item.file.name}</span>
      </p>
    </li>
  );
}
