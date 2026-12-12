import { Copy, ExternalLink } from "lucide-react";
import type { ReactElement, Ref } from "react";
import { toast } from "sonner";
import type { ContactOption } from "./contact-options";

const rowClass =
  "flex min-h-14 w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium wrap-anywhere hover:bg-muted active:bg-accent disabled:pointer-events-none disabled:text-muted-foreground motion-safe:transition-colors";

async function copyContact(label: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(label);
    toast.success("已复制联系方式");
  } catch {
    toast.error("复制失败，请长按联系方式复制");
  }
}

export function ListingContacts({
  contacts,
  ref,
}: {
  contacts: readonly ContactOption[];
  ref: Ref<HTMLHeadingElement>;
}): ReactElement | null {
  if (!contacts.length) return null;
  return (
    <section aria-labelledby="contacts-heading" className="space-y-3">
      <h2
        ref={ref}
        id="contacts-heading"
        tabIndex={-1}
        className="scroll-mt-[calc(var(--header-height)+1rem)] text-base font-semibold"
      >
        公开联系渠道
      </h2>
      <ul className="divide-y divide-border/60 rounded-2xl bg-surface-subtle p-1">
        {contacts.map(({ key, label, href, disabled }) => (
          <li key={key}>
            {disabled ? (
              <button type="button" disabled className={rowClass}>
                {label}
                <span className="shrink-0 text-xs">暂不可用</span>
              </button>
            ) : href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => toast.success("正在打开公开联系渠道")}
                className={rowClass}
              >
                {label}
                <ExternalLink className="size-4 shrink-0 text-primary" aria-hidden />
              </a>
            ) : (
              <button type="button" className={rowClass} onClick={() => void copyContact(label)}>
                {label}
                <Copy className="size-4 shrink-0 text-primary" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
