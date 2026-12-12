import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { ChevronRight, Gavel, Ticket } from "lucide-react";
import type { ReactElement } from "react";
import { CoverImage } from "../../../lib/cover-image";
import { AuctionCountdown } from "./auction-countdown";
import { StatusBadge } from "./status-badge";

interface AuctionTicketProps {
  session: components["schemas"]["AuctionCard"];
  seconds: number | undefined;
  urgent: boolean;
  detail?: components["schemas"]["AuctionDetail"];
}

export function AuctionTicket({
  session,
  seconds,
  urgent,
  detail,
}: AuctionTicketProps): ReactElement {
  const Title = detail ? "h1" : "h2";
  const reward = detail?.rules?.rewardQualificationName;
  const showClock = session.status === "ACTIVE" && session.biddable && seconds != null;
  const closed = session.status === "ACTIVE" && !session.biddable;
  const upcoming = session.status === "SCHEDULED" || (closed && seconds != null && seconds > 0);
  return (
    <>
      {session.coverUrl && (
        <CoverImage
          src={session.coverUrl}
          backdrop="amber"
          className={detail ? "aspect-[5/2] w-full" : "aspect-[3/1] w-full"}
        />
      )}
      <div className="relative isolate flex min-w-0 grow items-center gap-3 overflow-hidden bg-linear-to-br from-primary-soft/80 via-surface-subtle to-warning-soft/70 px-5 py-4">
        <div className="grid min-w-0 flex-1 gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={upcoming ? "SCHEDULED" : closed ? "PENDING" : session.status} />
            <span className="text-xs text-muted-foreground tabular-nums">
              {session.bidCount} 次出价
            </span>
          </div>
          <Title
            className={`text-base leading-snug font-semibold wrap-anywhere ${detail ? "md:text-xl" : "line-clamp-2"}`}
          >
            {session.title || "竞拍场次"}
          </Title>
          {reward && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground wrap-anywhere">
              <Ticket aria-hidden size={15} className="shrink-0" />
              {reward}
            </p>
          )}
        </div>
        {!session.coverUrl && (
          <span
            aria-hidden
            className="grid relative size-14 shrink-0 -rotate-12 place-items-center rounded-full bg-warning-soft text-warning-soft-foreground ring-1 ring-warning/20 before:absolute before:size-18 before:rounded-full before:border before:border-warning/15 after:absolute after:size-24 after:rounded-full after:border after:border-warning/10"
          >
            <Gavel strokeWidth={1.6} size={28} />
          </span>
        )}
        {!detail && session.id && (
          <ChevronRight aria-hidden size={16} className="shrink-0 text-muted-foreground" />
        )}
      </div>
      <div
        aria-hidden
        className="relative mx-5 border-t border-dashed border-input/70 before:absolute before:-top-2 before:-left-7 before:size-4 before:rounded-full before:bg-background after:absolute after:-top-2 after:-right-7 after:size-4 after:rounded-full after:bg-background"
      />
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 py-5 tabular-nums">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            {session.highestBidAmount == null ? "起拍价" : "当前最高价"}
          </p>
          <p className="mt-1 flex items-baseline gap-1 font-semibold text-primary">
            <span className={`tracking-tight wrap-anywhere ${detail ? "text-3xl" : "text-2xl"}`}>
              {session.highestBidAmount ?? session.startingPrice}
            </span>
            <span className="text-xs">分</span>
          </p>
        </div>
        {showClock ? (
          <AuctionCountdown seconds={seconds} urgent={urgent} large={Boolean(detail)} />
        ) : session.startsAt && upcoming ? (
          <time className="text-sm text-muted-foreground" dateTime={session.startsAt}>
            {formatLocal(session.startsAt)} 开始
          </time>
        ) : (
          session.effectiveEndsAt &&
          session.status !== "CANCELLED" && (
            <div className="grid gap-1 text-right text-xs text-muted-foreground">
              <span>截止时间</span>
              <time className="font-medium text-foreground" dateTime={session.effectiveEndsAt}>
                {formatLocal(session.effectiveEndsAt)}
              </time>
            </div>
          )
        )}
      </div>
    </>
  );
}
