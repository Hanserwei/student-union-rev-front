import { Button } from "@student-union/ui";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

interface RepeatableItemCardProps {
  index: number;
  summary: ReactNode;
  badges?: ReactNode;
  removeLabel: string;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  children: ReactNode;
}

/**
 * 动态列表的单条记录卡片：把序号、实时摘要、排序与移除操作收束到独立顶栏，
 * 避免操作按钮混入表单字段网格被拉伸变形。
 */
export function RepeatableItemCard({
  index,
  summary,
  badges,
  removeLabel,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
  children,
}: RepeatableItemCardProps): ReactElement {
  return (
    <fieldset className="min-w-0 overflow-hidden rounded-xl border border-border/80 bg-surface-subtle/50 transition-colors focus-within:border-primary/40 focus-within:bg-card">
      <legend className="sr-only">第 {index + 1} 项</legend>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-card/70 px-3.5 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-5 items-center rounded-md bg-muted px-1.5 font-mono text-[11px] font-medium text-muted-foreground tabular-nums"
          >
            #{index + 1}
          </span>
          <div className="min-w-0 truncate text-sm font-medium text-foreground">{summary}</div>
          {badges}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onMoveUp && onMoveDown && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="px-2 text-muted-foreground hover:text-foreground"
                disabled={!canMoveUp}
                aria-label={`上移第 ${index + 1} 项`}
                title="上移"
                onClick={onMoveUp}
              >
                <ArrowUp className="size-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="px-2 text-muted-foreground hover:text-foreground"
                disabled={!canMoveDown}
                aria-label={`下移第 ${index + 1} 项`}
                title="下移"
                onClick={onMoveDown}
              >
                <ArrowDown className="size-3.5" aria-hidden="true" />
              </Button>
            </>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive-soft-foreground"
            onClick={onRemove}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {removeLabel}
          </Button>
        </div>
      </div>
      <div className="p-3.5">{children}</div>
    </fieldset>
  );
}
