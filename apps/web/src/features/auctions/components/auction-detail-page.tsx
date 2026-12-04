import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { QueryError } from "../../../lib/query-error";
import { detailOptions } from "../api/queries";
import { useAuctionScope } from "../hooks/use-auction-scope";
import { AuctionHero } from "./auction-hero";
import { AuctionSkeleton } from "./auction-skeleton";
import { BidAction } from "./bid-action";
import { BidHistory } from "./bid-history";
import { BidList } from "./bid-list";
import { SettlementPanel } from "./settlement-panel";

const route = getRouteApi("/auctions/$auctionId");
export function AuctionDetailPage(): ReactElement {
  const { auctionId } = route.useParams();
  const scope = useAuctionScope();
  const query = useQuery(detailOptions(scope, auctionId));
  const [expanded, setExpanded] = useState(false);
  if (query.isPending) return <AuctionSkeleton detail />;
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />;
  const { data: detail, serverOffsetMs } = query.data;
  const { session, eligibility } = detail;
  if (!session)
    return (
      <BrowseEmpty title="暂无场次信息">
        <Button variant="outline" onClick={() => void query.refetch()}>
          重新获取场次
        </Button>
      </BrowseEmpty>
    );
  return (
    <article className={`grid min-w-0 gap-4 ${eligibility?.canBid ? "pb-16" : ""}`}>
      <AuctionHero
        key={auctionId}
        detail={detail}
        session={session}
        serverOffsetMs={serverOffsetMs}
        onExpire={() => void query.refetch()}
      />
      {eligibility ? (
        <BidAction
          key={`${auctionId}/${scope.owner}/${scope.city}`}
          eligibility={eligibility}
          step={session.minBidIncrement}
          scope={scope}
          auctionId={auctionId}
        />
      ) : (
        <BrowseEmpty title="暂未取得个人出价资格信息">
          <Button variant="outline" onClick={() => void query.refetch()}>
            重新获取资格
          </Button>
        </BrowseEmpty>
      )}
      <SettlementPanel detail={detail} />
      {[
        ["拍品说明", detail.itemDescription],
        ["竞拍规则", detail.rulesText],
        ["注意事项", detail.noticeText],
      ].map(
        ([label, body]) =>
          body && (
            <section key={label} className="grid gap-2 rounded-xl border border-border bg-card p-4">
              <h2 className="font-semibold">{label}</h2>
              <p className="whitespace-pre-line text-[15px] leading-relaxed wrap-anywhere">
                {body}
              </p>
            </section>
          ),
      )}
      <section className="grid gap-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">{expanded ? "全部出价记录" : "出价榜单"}</h2>
        {expanded ? (
          <BidHistory scope={scope} auctionId={auctionId} />
        ) : detail.bids?.length ? (
          <BidList bids={detail.bids} />
        ) : (
          <p className="py-3 text-sm text-muted-foreground">本场暂无出价。</p>
        )}
        <Button variant="outline" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "收起全部记录" : "查看全部出价记录"}
        </Button>
      </section>
    </article>
  );
}
