import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import type { ReactElement } from "react";
import { PublicAvatar } from "../../../lib/public-avatar";

export function BidList({ bids }: { bids: components["schemas"]["BidEntry"][] }): ReactElement {
  return (
    <ol className="divide-y divide-border">
      {bids.map(({ bidAmount, bidder, placedAt }) => (
        <li key={bidAmount} className="flex min-w-0 items-center gap-3 py-2 tabular-nums">
          <PublicAvatar src={bidder?.avatarUrl} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{bidder?.displayName ?? "会员"}</p>
            {placedAt && (
              <time dateTime={placedAt} className="text-xs text-muted-foreground">
                {formatLocal(placedAt)}
              </time>
            )}
          </div>
          <strong className="text-sm font-semibold">{bidAmount} 分</strong>
        </li>
      ))}
    </ol>
  );
}
