import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
import { Crown, TrendingDown } from "lucide-react";
import type { ReactElement } from "react";

export function BidStanding({
  session,
  amount,
}: {
  session: components["schemas"]["AuctionCard"];
  amount: number | null | undefined;
}): ReactElement | null {
  const highest = session.highestBidAmount;
  // 出价历史和详情可能来自不同快照。只比较同场金额，不凭脱敏昵称、行序或未结算的最高价推断中标人。
  if (
    !session.biddable ||
    session.status !== "ACTIVE" ||
    amount == null ||
    highest == null ||
    amount > highest
  )
    return null;
  return amount === highest ? (
    <Badge variant="success">
      <Crown size={13} aria-hidden />
      当前领先
    </Badge>
  ) : (
    <Badge variant="warning">
      <TrendingDown size={13} aria-hidden />
      已被超越
    </Badge>
  );
}
