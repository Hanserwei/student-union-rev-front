import type { components } from "@student-union/api-client";
import { Button, Input, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { ProblemNotice } from "../../../lib/problem-notice";
import { listingOptions } from "../../listings";

type Selection = components["schemas"]["CollectionSelection"];
export function ManualSelection({
  cityCode,
  value,
  onChange,
}: {
  cityCode: string;
  value: Selection[];
  onChange: (v: Selection[]) => void;
}): ReactElement {
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(0);
  const result = useQuery({
    ...listingOptions({ cityCode, q: search.trim() || null, page, size: 10 }),
    enabled: Boolean(cityCode),
  });
  const rows = result.data?.items ?? [];
  const [labels, setLabels] = useState<Record<string, string>>({});
  function reorder(from: number, to: number): void {
    const moved = [...value];
    const [item] = moved.splice(from, 1);
    if (!item || to < 0 || to >= value.length) return;
    moved.splice(to, 0, item);
    onChange(moved.map((s, sortOrder) => ({ ...s, sortOrder })));
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <section className="grid content-start gap-2">
        <h3 className="text-sm font-medium">同城档案</h3>
        <Input
          type="search"
          aria-label="检索同城档案"
          placeholder="输入编号或花名"
          disabled={!cityCode}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        {!cityCode ? (
          <p className="text-sm text-muted-foreground">请先选择所属城市。</p>
        ) : result.isPending ? (
          <Skeleton className="h-20" />
        ) : result.isError ? (
          <ProblemNotice error={result.error} onRetry={() => void result.refetch()} />
        ) : (
          <>
            {!rows.length && (
              <p className="text-sm text-muted-foreground">未找到同城档案，可更换关键词。</p>
            )}
            <ul className="divide-y divide-border">
              {rows.map((r) => {
                const id = r.id;
                if (!id || r.cityCode !== cityCode) return null;
                const label = [r.displayCode, r.stageName].filter(Boolean).join(" · ") || id;
                return (
                  <li key={id} className="flex items-center justify-between gap-2 py-1 text-sm">
                    <span className="truncate">{label}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={value.some((s) => s.listingId === id)}
                      onClick={() => {
                        setLabels({ ...labels, [id]: label });
                        onChange([...value, { listingId: id, sortOrder: value.length }]);
                      }}
                    >
                      选入
                    </Button>
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center justify-between gap-2">
              <Button
                variant="outline"
                type="button"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((n) => n - 1)}
              >
                上一页
              </Button>
              <span className="text-xs tabular-nums">第 {page + 1} 页</span>
              <Button
                variant="outline"
                type="button"
                size="sm"
                disabled={page + 1 >= catalogPageCount(result.data?.totalElements ?? 0, 10)}
                onClick={() => setPage((n) => n + 1)}
              >
                下一页
              </Button>
            </div>
          </>
        )}
      </section>
      <section className="grid content-start gap-2">
        <h3 className="text-sm font-medium">选入顺序（{value.length}）</h3>
        {!value.length && <p className="text-sm text-muted-foreground">尚未选入档案。</p>}
        <ol className="grid gap-1">
          {value.map((s, i) => (
            <li
              key={s.listingId}
              className="flex flex-wrap items-center gap-1 rounded-md bg-muted p-1 text-xs"
            >
              <span className="min-w-0 flex-1 truncate tabular-nums">
                {i + 1}.{" "}
                {labels[s.listingId] ??
                  rows.find((r) => r.id === s.listingId)?.displayCode ??
                  s.listingId}
              </span>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                disabled={i === 0}
                onClick={() => reorder(i, i - 1)}
              >
                上移
              </Button>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                disabled={i === value.length - 1}
                onClick={() => reorder(i, i + 1)}
              >
                下移
              </Button>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => onChange(value.filter((x) => x.listingId !== s.listingId))}
              >
                移除
              </Button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
