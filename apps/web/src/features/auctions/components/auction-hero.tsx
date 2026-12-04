import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Clock3 } from "lucide-react";
import type { ReactElement } from "react";
import { CoverImage } from "../../../lib/cover-image";
import { clockLabel, useAuctionClock } from "../hooks/use-auction-clock";
import { StatusBadge } from "./status-badge";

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
    <header className="grid min-w-0 gap-3 overflow-hidden rounded-xl border border-border bg-card">
      <CoverImage src={session.coverUrl} className="aspect-[3/1] w-full" />
      <div className="grid gap-3 px-4 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <StatusBadge status={session.status} />
          {rules?.rewardQualificationName && (
            <span className="wrap-anywhere">{rules.rewardQualificationName}</span>
          )}
        </div>
        <h1 className="font-semibold leading-snug wrap-anywhere md:text-xl">
          {session.title ?? "竞拍场次"}
        </h1>
        <div className="flex flex-wrap gap-x-6 gap-y-2 tabular-nums">
          <div>
            <p className="text-xs text-muted-foreground">
              {session.highestBidAmount == null ? "起拍价" : "当前最高价"}
            </p>
            <p className="font-semibold">{session.highestBidAmount ?? session.startingPrice} 分</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">出价次数</p>
            <p className="font-semibold">{session.bidCount} 次</p>
          </div>
          {seconds != null && (
            <div className={inWindow ? "text-warning" : ""}>
              <p className="flex items-center gap-1 text-xs">
                <Clock3 size={13} />
                剩余时间
              </p>
              <p className="font-semibold">{clockLabel(seconds)}</p>
            </div>
          )}
        </div>
        {session.status === "SCHEDULED" && session.startsAt && (
          <p className="text-sm text-muted-foreground tabular-nums">
            {formatLocal(session.startsAt)} 开始
          </p>
        )}
        {inWindow && (
          <p className="rounded-lg bg-warning/10 p-3 text-sm text-warning tabular-nums">
            最后 {rules.antiSnipingWindowSeconds} 秒出价延长 {rules.extensionStepSeconds} 秒，已延{" "}
            {detail.totalExtendedSeconds} 秒 / 还可延 {detail.remainingExtensionSeconds} 秒
          </p>
        )}
      </div>
    </header>
  );
}
