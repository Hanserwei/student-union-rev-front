import { Checkbox, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { type ReactElement, useId } from "react";
import { tagGroupOptions } from "../features/tags";
import { ProblemNotice } from "./problem-notice";

export function CatalogTags({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}): ReactElement {
  const groupId = useId();
  const groups = useQuery(tagGroupOptions());
  if (groups.isPending) return <Skeleton className="h-10 w-full" />;
  if (groups.isError)
    return <ProblemNotice error={groups.error} onRetry={() => void groups.refetch()} />;
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-medium">标签选择</legend>
      {!groups.data.some((g) => g.tags?.length) && (
        <p className="text-muted-foreground">标签字典暂无可选项。</p>
      )}
      {groups.data.map((g) => (
        <div key={g.id ?? g.code} className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">{g.name}</span>
          {g.tags?.map((t) => {
            const id = t.id;
            if (!id) return null;
            return (
              <label
                key={id}
                htmlFor={`${groupId}-${id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 text-sm has-[[data-checked]]:border-primary/30 has-[[data-checked]]:bg-primary-soft has-[[data-disabled]]:text-muted-foreground md:min-h-8"
              >
                <Checkbox
                  id={`${groupId}-${id}`}
                  aria-label={t.name ?? t.code}
                  checked={value.includes(id)}
                  disabled={(!g.enabled || !t.enabled) && !value.includes(id)}
                  onCheckedChange={(checked) =>
                    onChange(checked ? [...value, id] : value.filter((x) => x !== id))
                  }
                />
                {t.name ?? t.code}
              </label>
            );
          })}
        </div>
      ))}
    </fieldset>
  );
}
