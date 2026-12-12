import type { components } from "@student-union/api-client";
import { TimerReset } from "lucide-react";
import type { ReactElement } from "react";
import { useAuctionClock } from "../hooks/use-auction-clock";
import { AuctionTicket } from "./auction-ticket";

type Detail = components["schemas"]["AuctionDetail"];
export function AuctionHero({
  detail,
  session,
  serverOffsetMs,
  onExpire,
}: {
  detail: Detail;
  session: NonNullable<Detail["session"]>;
  serverOffsetMs: number;
  onExpire: () => void;
}): ReactElement {
  const seconds = useAuctionClock(
    session.status === "ACTIVE" ? session.effectiveEndsAt : undefined,
    serverOffsetMs,
    onExpire,
  );
  const { rules } = detail;
  // 延时规则、累计时长及预算均由场次返回，倒计时归零只请求核对，不在本地结算。
  const inWindow =
    rules &&
    seconds != null &&
    seconds > 0 &&
    seconds <= rules.antiSnipingWindowSeconds &&
    detail.remainingExtensionSeconds > 0;
  return (
    <header className="min-w-0 overflow-hidden rounded-2xl bg-surface-subtle shadow-card">
      <AuctionTicket
        session={session}
        seconds={seconds}
        urgent={Boolean(inWindow)}
        detail={detail}
      />
      {session.biddable && inWindow && (
        <div className="flex items-start gap-2 bg-warning-soft px-5 py-3 text-sm leading-relaxed text-warning-soft-foreground tabular-nums">
          <TimerReset aria-hidden className="mt-1 size-4 shrink-0" />
          <p className="text-balance">
            最后 {rules.antiSnipingWindowSeconds} 秒出价延长{" "}
            {Math.min(rules.extensionStepSeconds, detail.remainingExtensionSeconds)} 秒，已延{" "}
            {detail.totalExtendedSeconds} 秒 / 还可延 {detail.remainingExtensionSeconds} 秒
          </p>
        </div>
      )}
      {session.biddable &&
        detail.remainingExtensionSeconds === 0 &&
        detail.totalExtendedSeconds > 0 && (
          <p className="px-5 pb-4 text-xs text-muted-foreground tabular-nums">
            已延时 {detail.totalExtendedSeconds} 秒，延时额度已用尽。
          </p>
        )}
    </header>
  );
}
