import { formatLocal } from "@student-union/domain";
import { Badge, Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { myAuctionOptions } from "../api/queries";
import { useAuctionScope } from "../hooks/use-auction-scope";
import { myAuctionTabs } from "../schemas/auction-search";
import { AuctionCard } from "./auction-card";
import { AuctionSkeleton } from "./auction-skeleton";
import { AuctionTabs } from "./auction-tabs";

const states = new Map([
  ["HELD", "竞价冻结中"],
  ["SETTLED_WINNER", "已中标"],
  ["REFUNDED", "已退款"],
]);
const route = getRouteApi("/me_/auctions");
export function MyAuctions(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { page, size, tab } = search;
  const query = useQuery(myAuctionOptions(useAuctionScope(), search));
  return (
    <section aria-label="我的参拍" className="grid gap-4">
      <AuctionTabs
        labels={myAuctionTabs}
        value={tab}
        onChange={(tab) => void navigate({ search: { tab, page: 0, size } })}
      />
      {query.isPending ? (
        <AuctionSkeleton />
      ) : query.isError ? (
        <QueryError error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          {query.data.items?.some((item) => item.session) ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {query.data.items.map(
                ({ session, myHighestBid, myFrozenPoints, qualification, settlementState }) =>
                  session && (
                    <li key={session.id ?? session.title}>
                      <AuctionCard session={session}>
                        <div className="grid gap-2 border-t border-border pt-3 text-sm">
                          {settlementState && (
                            <Badge variant="secondary" className="w-fit">
                              {states.get(settlementState) ?? settlementState}
                            </Badge>
                          )}
                          <p>
                            我的最高出价 {myHighestBid} 分 · 当前冻结 {myFrozenPoints} 分
                          </p>
                          {qualification && (
                            <p className="text-success wrap-anywhere">
                              {qualification.qualificationName}
                              {qualification.grantedAt &&
                                ` · ${formatLocal(qualification.grantedAt)} 授予`}
                            </p>
                          )}
                        </div>
                      </AuctionCard>
                    </li>
                  ),
              )}
            </ul>
          ) : (
            <BrowseEmpty title="暂无符合条件的参拍记录">
              {page || tab !== "ALL" ? (
                <Button
                  variant="outline"
                  onClick={() => void navigate({ search: { tab: "ALL", page: 0, size } })}
                >
                  查看全部参拍
                </Button>
              ) : (
                <Link
                  to="/auctions"
                  search={{ page: 0, size: 20, tab: "ACTIVE" }}
                  className="inline-flex min-h-11 items-center px-3 text-sm text-primary"
                >
                  前往竞拍大厅
                </Link>
              )}
            </BrowseEmpty>
          )}
          <Pagination
            page={page}
            size={size}
            total={query.data.totalElements ?? 0}
            onPage={(page) => void navigate({ search: { ...search, page } })}
          />
        </>
      )}
    </section>
  );
}
