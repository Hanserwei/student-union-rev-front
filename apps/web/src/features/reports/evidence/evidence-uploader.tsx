import { ApiProblemError } from "@student-union/api-client";
import { Button, FieldError } from "@student-union/ui";
import { ImagePlus } from "lucide-react";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { TraceId } from "../../../lib/trace-id";
import { uploadEvidence } from "../api/report-submission";
import type { EvidenceItem } from "./evidence-item";

interface EvidenceUploaderProps {
  city: string | undefined;
  limit: number;
  items: EvidenceItem[];
  update: (change: (items: EvidenceItem[]) => EvidenceItem[]) => void;
}

const imageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function EvidenceUploader({
  city,
  limit,
  items,
  update,
}: EvidenceUploaderProps): ReactElement {
  const resources = useRef(new Map<string, { preview: string; controller: AbortController }>());
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const owned = resources.current;
    // 凭证限于当前草稿：离开或切换账号、城市、档案时中止上传并释放本地私有预览。
    return () => {
      for (const resource of owned.values()) {
        resource.controller.abort();
        URL.revokeObjectURL(resource.preview);
      }
      owned.clear();
    };
  }, []);

  async function send(item: EvidenceItem, signal: AbortSignal): Promise<void> {
    let result: EvidenceItem;
    try {
      const claim = await uploadEvidence(city, item.file, signal);
      result = { ...item, status: "ready", claim };
    } catch (error) {
      result = { ...item, status: "failed", error };
    }
    if (!signal.aborted)
      update((list) => list.map((entry) => (entry.id === item.id ? result : entry)));
  }

  function add(files: File[]): void {
    let warning = "";
    for (const file of files) {
      if (resources.current.size >= limit) {
        warning = `最多可附带 ${limit} 张凭证。`;
        break;
      }
      if (!imageTypes.includes(file.type) || file.size > 10 * 1024 * 1024 || file.size === 0) {
        warning = "请选择非空的 JPEG、PNG、WebP 或 GIF 图片，每张不超过 10 MB。";
        continue;
      }
      const controller = new AbortController();
      const id = crypto.randomUUID();
      const preview = URL.createObjectURL(file);
      const item: EvidenceItem = { id, file, preview, status: "uploading" };
      resources.current.set(id, { preview, controller });
      update((list) => [...list, item]);
      void send(item, controller.signal);
    }
    setNotice(warning);
  }

  function remove(item: EvidenceItem): void {
    const resource = resources.current.get(item.id);
    if (!resource) return;
    resource.controller.abort();
    URL.revokeObjectURL(resource.preview);
    resources.current.delete(item.id);
    update((list) => list.filter((entry) => entry.id !== item.id));
    setNotice("");
  }

  function retry(item: EvidenceItem): void {
    const resource = resources.current.get(item.id);
    if (!resource || item.status !== "failed") return;
    update((list) =>
      list.map((entry) => (entry.id === item.id ? { ...entry, status: "uploading" } : entry)),
    );
    void send(item, resource.controller.signal);
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">
        仅供审核人员核验。每张不超过 10 MB，最多 {limit} 张。
      </p>
      <label className="relative flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-input text-sm font-medium text-primary focus-within:outline-2 active:bg-muted">
        <ImagePlus aria-hidden size={17} /> 添加凭证图片
        <input
          aria-label="添加凭证图片"
          type="file"
          accept={imageTypes.join(",")}
          multiple
          className="absolute inset-0 w-full cursor-pointer text-base opacity-0"
          onChange={(event) => {
            add(Array.from(event.currentTarget.files ?? []));
            event.currentTarget.value = "";
          }}
        />
      </label>
      {notice && <FieldError>{notice}</FieldError>}
      {items.map((item, index) => (
        <div className="flex items-center gap-2 border-b border-border py-1" key={item.id}>
          <img
            src={item.preview}
            alt={`凭证 ${index + 1} 预览`}
            className="size-14 shrink-0 rounded-md object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">{item.file.name}</p>
            <p role="status" className="text-xs text-muted-foreground">
              {item.status === "ready"
                ? "已上传"
                : item.status === "uploading"
                  ? "正在上传"
                  : "上传失败"}
            </p>
            {item.status === "failed" && item.error instanceof ApiProblemError && (
              <p className="text-xs text-destructive">{item.error.message}</p>
            )}
            {item.status === "failed" &&
              item.error instanceof ApiProblemError &&
              item.error.status >= 500 &&
              item.error.traceId && <TraceId value={item.error.traceId} />}
          </div>
          {item.status === "failed" && (
            <Button
              type="button"
              variant="outline"
              aria-label={`重试凭证 ${index + 1}`}
              onClick={() => retry(item)}
            >
              重试
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            aria-label={`删除凭证 ${index + 1}`}
            onClick={() => remove(item)}
          >
            删除
          </Button>
        </div>
      ))}
    </div>
  );
}
