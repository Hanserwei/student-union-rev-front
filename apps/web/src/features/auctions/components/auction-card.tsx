import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { CoverImage } from "../../../lib/cover-image";
import { clockLabel, useAuctionClock } from "../hooks/use-auction-clock";
import { StatusBadge } from "./status-badge";

type Session = components["schemas"]["AuctionCard"];
export function AuctionCard({
  session,
  serverOffsetMs,
  children,
}: {
  session: Session;
  serverOffsetMs?: number;
  children?: ReactNode;
}): ReactElement {
  const deadline =
    session.status === "ACTIVE" && serverOffsetMs !== undefined
      ? session.effectiveEndsAt
      : undefined;
  const seconds = useAuctionClock(deadline, serverOffsetMs ?? 0);
  const content = (
    <>
      <div className="flex items-center gap-3">
        <CoverImage src={session.coverUrl} className="size-16 rounded-lg sm:size-20" />
        <div className="min-w-0 flex-1 space-y-1">
          <StatusBadge status={session.status} />
          <h2 className="line-clamp-2 font-semibold leading-snug wrap-anywhere">
            {session.title ?? "竞拍场次"}
          </h2>
        </div>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          {session.highestBidAmount == null ? "起拍价" : "当前最高价"}{" "}
          <strong className="text-base font-semibold text-foreground">
            {session.highestBidAmount ?? session.startingPrice}
          </strong>{" "}
          分
        </span>
        <span>{session.bidCount} 次出价</span>
        {seconds != null && (
          <span
            className={
              seconds <= 60
                ? "rounded-full bg-warning-soft px-2 py-1 font-medium text-warning-soft-foreground"
                : ""
            }
          >
            剩余 {clockLabel(seconds)}
          </span>
        )}
        {session.status === "SCHEDULED" && session.startsAt && (
          <span>{formatLocal(session.startsAt)} 开始</span>
        )}
      </div>
      {children}
    </>
  );
  const style =
    "grid min-w-0 gap-3 rounded-xl border border-border/80 bg-card p-4 tabular-nums shadow-xs";
  return session.id ? (
    <Link
      to="/auctions/$auctionId"
      params={{ auctionId: session.id }}
      className={`${style} active:bg-muted`}
    >
      {content}
    </Link>
  ) : (
    <article className={style}>{content}</article>
  );
}
