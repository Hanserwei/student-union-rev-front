import type { components } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { Bell, ChevronDown, X } from "lucide-react";
import { type ReactElement, useId, useState } from "react";
import { ArticleBody } from "../../../lib/article-body";
import { safeHttps } from "../../../lib/links";

interface NoticeBarProps {
  notice: components["schemas"]["NoticeView"];
  storageKey: string;
}

export function NoticeBar({ notice, storageKey }: NoticeBarProps): ReactElement | null {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();
  if (dismissed) return null;
  return (
    <aside className="min-w-0 rounded-xl border border-primary/15 bg-primary-soft/65 px-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded(!expanded)}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left text-sm active:bg-accent"
        >
          <Bell size={16} className="shrink-0 text-primary" aria-hidden="true" />
          <span className="flex-1 truncate">{notice.title || notice.summary || "站点通知"}</span>
          <ChevronDown aria-hidden="true" size={14} className={expanded ? "rotate-180" : ""} />
        </button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="关闭本条通知"
          onClick={() => {
            setDismissed(true);
            try {
              sessionStorage.setItem(storageKey, "1");
            } catch {
              /* 存储不可用时仍允许本页关闭。 */
            }
          }}
        >
          <X size={15} />
        </Button>
      </div>
      {expanded && (
        <div
          id={contentId}
          className="grid min-w-0 gap-2 border-t border-border p-3 text-[15px] leading-relaxed wrap-anywhere [&_a]:text-primary [&_a]:underline"
        >
          {notice.summary && <p>{notice.summary}</p>}
          {notice.content && <ArticleBody>{notice.content}</ArticleBody>}
          {notice.links?.map((link) => {
            const href = safeHttps(link.url);
            return (
              href && (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center"
                >
                  {link.label || href}
                </a>
              )
            );
          })}
        </div>
      )}
    </aside>
  );
}
