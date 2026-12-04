import { Inbox } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

export function BrowseEmpty({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}): ReactElement {
  return (
    <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center">
      <Inbox aria-hidden className="size-6 text-muted-foreground" />
      <p className="text-sm font-medium">{title}</p>
      {children}
    </div>
  );
}
