import type { components } from "@student-union/api-client";
import { ExternalLink } from "lucide-react";
import type { ReactElement } from "react";
import { safeHttps } from "../../../lib/links";

export function ExternalLinks({
  links,
}: {
  links: readonly components["schemas"]["LinkView"][];
}): ReactElement | null {
  const safeLinks = links.flatMap(({ label, url }) => {
    const href = safeHttps(url);
    return href ? [{ label: label || href, href }] : [];
  });
  if (safeLinks.length === 0) return null;
  return (
    <div className="grid gap-2">
      {safeLinks.map(({ href, label }) => (
        <a
          key={href + label}
          target="_blank"
          rel="noopener noreferrer"
          href={href}
          className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-border px-3 text-sm text-primary active:bg-accent"
        >
          <ExternalLink size={15} aria-hidden className="shrink-0" />
          <span className="wrap-anywhere">{label}</span>
        </a>
      ))}
    </div>
  );
}
