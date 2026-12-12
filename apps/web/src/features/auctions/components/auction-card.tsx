import type { components } from "@student-union/api-client";
import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { useAuctionClock } from "../hooks/use-auction-clock";
import { AuctionTicket } from "./auction-ticket";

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
  // 大厅没有场次规则和延时额度，只提示最后 60 秒；能否延时由详情接口确认。
  const urgent = seconds != null && seconds > 0 && seconds <= 60;
  const content = (
    <>
      <AuctionTicket session={session} seconds={seconds} urgent={urgent} />
      {children}
    </>
  );
  const style =
    "flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-surface-subtle tabular-nums";
  return session.id ? (
    <Link
      to="/auctions/$auctionId"
      params={{ auctionId: session.id }}
      className={`${style} hover:shadow-card motion-safe:transition-[scale,box-shadow] motion-safe:active:scale-[0.98]`}
    >
      {content}
    </Link>
  ) : (
    <article className={style}>{content}</article>
  );
}
