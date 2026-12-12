import { IdCard } from "lucide-react";
import type { ReactElement } from "react";

export function AccountHeading({ title, hint }: { title: string; hint: string }): ReactElement {
  return (
    <header className="flex items-center gap-3 py-2">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
        <IdCard aria-hidden strokeWidth={1.7} />
      </span>
      <div>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      </div>
    </header>
  );
}
