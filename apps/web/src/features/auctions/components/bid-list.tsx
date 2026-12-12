import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import type { ReactElement } from "react";
import { PublicAvatar } from "../../../lib/public-avatar";
import { BidStanding } from "./bid-standing";

export function BidList({
  bids,
  session,
}: {
  bids: components["schemas"]["BidEntry"][];
  session: components["schemas"]["AuctionCard"];
}): ReactElement {
  return (
    <ol aria-label="出价时间轴" className="grid min-w-0 gap-4">
      {bids.map(({ bidAmount, bidder, placedAt }) => {
        const leading = session.biddable && session.highestBidAmount === bidAmount;
        return (
          <li
            key={bidAmount}
            className="group relative flex min-w-0 items-start gap-3 tabular-nums"
          >
            <span
              aria-hidden
              className="absolute top-9 -bottom-4 left-4.5 w-px bg-border group-last:hidden"
            />
            <PublicAvatar
              src={bidder?.avatarUrl}
              size={leading ? "size-9 ring-2 ring-success/35" : "size-9"}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{bidder?.displayName || "会员"}</p>
              {placedAt && (
                <time dateTime={placedAt} className="text-xs text-muted-foreground">
                  {formatLocal(placedAt)}
                </time>
              )}
            </div>
            <div className="grid max-w-2/5 justify-items-end gap-1 text-right">
              <strong
                className={`text-base leading-tight font-semibold wrap-anywhere ${leading ? "text-success" : ""}`}
              >
                {bidAmount} 分
              </strong>
              <BidStanding session={session} amount={bidAmount} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
