import { Button } from "@student-union/ui";
import { History, Trash2 } from "lucide-react";
import type { ReactElement } from "react";

interface SearchHistoryProps {
  entries: readonly string[];
  onSelect: (keyword: string) => void;
  onClear: () => void;
}

export function SearchHistory({
  entries,
  onSelect,
  onClear,
}: SearchHistoryProps): ReactElement | null {
  if (!entries.length) return null;
  return (
    <section aria-label="搜索历史" className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <History aria-hidden size={17} className="text-muted-foreground" />
          搜索历史
        </h2>
        <Button
          variant="ghost"
          className="min-h-11 rounded-full px-3 text-xs text-muted-foreground"
          onClick={onClear}
        >
          <Trash2 aria-hidden size={14} />
          清空历史
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {entries.map((keyword) => (
          <Button
            key={keyword}
            variant="ghost"
            className="min-h-11 max-w-full rounded-full bg-surface-subtle text-secondary-foreground tabular-nums hover:bg-muted"
            onClick={() => onSelect(keyword)}
          >
            <span className="truncate">{keyword}</span>
          </Button>
        ))}
      </div>
    </section>
  );
}
