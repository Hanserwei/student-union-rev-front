import { Badge, Button } from "@student-union/ui";
import { Plus } from "lucide-react";
import { type ReactElement, type ReactNode, useId } from "react";

interface RepeatableSectionProps {
  title: string;
  description: string;
  icon: ReactNode;
  count: number;
  addLabel: string;
  onAdd: () => void;
  headerActions?: ReactNode;
  notice?: ReactNode;
  emptyText: string;
  error?: ReactNode;
  children: ReactNode;
}

/**
 * B 端动态列表区块容器：统一提供标题、数量徽标、说明文案、空态引导与右上角新增入口，
 * 避免多个可增删列表各自散落裸按钮与无层次分隔线。
 */
export function RepeatableSection({
  title,
  description,
  icon,
  count,
  addLabel,
  onAdd,
  headerActions,
  notice,
  emptyText,
  error,
  children,
}: RepeatableSectionProps): ReactElement {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="grid gap-3.5 rounded-xl border border-border bg-card p-4 shadow-xs"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground"
          >
            {icon}
          </span>
          <div className="grid min-w-0 gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="text-base font-semibold tracking-tight">
                {title}
              </h2>
              <Badge variant={count > 0 ? "info" : "secondary"} className="tabular-nums">
                共 {count} 项
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerActions}
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <Plus className="size-3.5" aria-hidden="true" />
            {addLabel}
          </Button>
        </div>
      </header>
      {notice}
      {count === 0 ? (
        <div className="rounded-xl border border-dashed border-border/90 bg-surface-subtle/60 px-4 py-6 text-center">
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        </div>
      ) : (
        <div className="grid gap-3">{children}</div>
      )}
      {error}
    </section>
  );
}
