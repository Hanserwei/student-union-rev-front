import type { components } from "@student-union/api-client";
import { Button, Card } from "@student-union/ui";
import { Copy, ExternalLink } from "lucide-react";
import type { ReactElement } from "react";
import { toast } from "sonner";
import { safeHttps } from "../../../lib/links";

type Contact = components["schemas"]["ContactResponse"];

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
}: {
  contacts: readonly Contact[];
}): ReactElement | null {
  const visible = contacts.filter(
    (contact) => contact.displayLabel?.trim() || contact.channel?.trim(),
  );
  if (!visible.length) return null;
  return (
    <Card className="rounded-xl p-4">
      <h2 className="font-semibold">公开联系渠道</h2>
      <ul className="mt-2 space-y-2">
        {visible
          .toSorted((a, b) => a.sortOrder - b.sortOrder)
          .map((contact) => {
            const label = contact.displayLabel?.trim() || contact.channel?.trim() || "";
            const href = safeHttps(contact.externalUrl);
            const disabled = !contact.available || (!!contact.externalUrl && !href);
            return (
              <li key={`${contact.channel}-${label}-${contact.sortOrder}`}>
                {disabled ? (
                  <Button
                    disabled
                    variant="outline"
                    className="min-h-11 w-full justify-between whitespace-normal text-left"
                  >
                    {label}
                    <span className="shrink-0 text-xs">暂不可用</span>
                  </Button>
                ) : href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => toast.success("正在打开公开联系渠道")}
                    className="flex min-h-11 items-center justify-between gap-2 rounded-lg border px-4 py-2 text-sm font-medium text-primary active:bg-accent"
                  >
                    {label}
                    <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <Button
                    variant="outline"
                    className="min-h-11 w-full justify-between whitespace-normal text-left"
                    onClick={() => void copyContact(label)}
                  >
                    {label}
                    <Copy className="size-4 shrink-0" aria-hidden="true" />
                  </Button>
                )}
              </li>
            );
          })}
      </ul>
    </Card>
  );
}
