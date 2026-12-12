import { Button } from "@student-union/ui";
import { Check, Copy } from "lucide-react";
import { type ReactElement, useState } from "react";

export function InviteSharing({ inviteCode }: { inviteCode: string }): ReactElement {
  const share = new URL("/register", window.location.origin);
  share.searchParams.set("inviteCode", inviteCode);
  const [feedback, setFeedback] = useState<{ label: string; success: boolean }>();
  async function copy(label: string, value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ label, success: true });
    } catch {
      setFeedback({ label, success: false });
    }
  }
  return (
    <div className="divide-y divide-border rounded-xl bg-card px-3.5">
      {(
        [
          ["专属邀请码", inviteCode],
          ["注册分享链接", share.href],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p
              className={`mt-1 select-all font-mono tabular-nums wrap-anywhere ${value === inviteCode ? "text-xl font-semibold tracking-wider" : "text-sm"}`}
            >
              {value}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="bg-primary-soft text-primary-soft-foreground"
            aria-label={`复制${label}`}
            onClick={() => void copy(label, value)}
          >
            {feedback?.label === label && feedback.success ? (
              <Check size={17} />
            ) : (
              <Copy size={17} />
            )}
          </Button>
        </div>
      ))}
      {feedback && (
        <p role="status" className="py-2 text-xs text-muted-foreground">
          {feedback.success ? `${feedback.label}已复制` : "请长按上方文字手动复制"}
        </p>
      )}
    </div>
  );
}
