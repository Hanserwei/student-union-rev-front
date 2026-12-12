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
    <div className="grid min-w-0 justify-items-center gap-3 rounded-2xl bg-surface-subtle px-4 py-8 text-center wrap-anywhere [&>a]:rounded-full [&>a]:px-4 [&>a]:font-medium [&>button]:rounded-full">
      <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <Inbox aria-hidden size={23} strokeWidth={1.7} />
      </span>
      <p className="text-[15px] font-medium leading-relaxed">{title}</p>
      {children}
    </div>
  );
}
