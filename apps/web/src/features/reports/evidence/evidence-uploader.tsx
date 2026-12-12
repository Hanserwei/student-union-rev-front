import { ApiProblemError } from "@student-union/api-client";
import { Button, FieldError } from "@student-union/ui";
import { ImagePlus, RotateCw } from "lucide-react";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { TraceId } from "../../../lib/trace-id";
import { uploadEvidence } from "../api/report-submission";
import type { EvidenceItem } from "./evidence-item";
import { EvidencePreview } from "./evidence-preview";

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
    <div className="grid min-w-0 gap-3">
      <p className="text-sm leading-relaxed tabular-nums text-muted-foreground">
        仅供审核人员核验。每张不超过 10 MB，最多 {limit} 张。
      </p>
      {items.length > 0 && (
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4" aria-label="凭证图片">
          {items.map((item, index) => (
            <EvidencePreview
              key={item.id}
              item={item}
              number={index + 1}
              onRemove={() => remove(item)}
            />
          ))}
        </ul>
      )}
      {items.map((item, index) => {
        if (item.status !== "failed") return null;
        const problem = item.error instanceof ApiProblemError ? item.error : undefined;
        return (
          <div
            key={item.id}
            className="rounded-xl bg-destructive-soft p-3 text-sm text-destructive-soft-foreground"
          >
            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 tabular-nums">
                凭证 {index + 1} · {problem?.message ?? "上传失败，请重试。"}
              </p>
              <Button
                type="button"
                variant="ghost"
                className="rounded-full bg-card px-3"
                aria-label={`重试凭证 ${index + 1}`}
                onClick={() => retry(item)}
              >
                <RotateCw size={14} aria-hidden />
                重试
              </Button>
            </div>
            {problem && problem.status >= 500 && problem.traceId && (
              <TraceId value={problem.traceId} />
            )}
          </div>
        );
      })}
      <label className="relative flex min-h-14 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl bg-card px-3 text-sm font-medium text-primary focus-within:outline-2 focus-within:outline-ring active:bg-muted has-[:disabled]:cursor-default has-[:disabled]:text-muted-foreground">
        <ImagePlus aria-hidden size={18} />
        {items.length >= limit ? "凭证已达上限" : "添加凭证图片"}
        <span className="text-xs tabular-nums text-muted-foreground">
          {items.length} / {limit}
        </span>
        <input
          aria-label="添加凭证图片"
          type="file"
          accept={imageTypes.join(",")}
          multiple
          disabled={items.length >= limit}
          className="absolute inset-0 size-full cursor-pointer text-base opacity-0 disabled:cursor-default"
          onChange={(event) => {
            add(Array.from(event.currentTarget.files ?? []));
            event.currentTarget.value = "";
          }}
        />
      </label>
      {notice && <FieldError>{notice}</FieldError>}
    </div>
  );
}
