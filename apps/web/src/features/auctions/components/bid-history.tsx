import type { components } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { auctionClient, auctionKey } from "../api/queries";
import type { AuctionScope } from "../hooks/use-auction-scope";
import { BidList } from "./bid-list";

export function BidHistory({
  scope,
  auctionId,
  session,
}: {
  scope: AuctionScope;
  auctionId: string;
  session: components["schemas"]["AuctionCard"];
}): ReactElement {
  const query = useInfiniteQuery({
    queryKey: [...auctionKey(scope), "history", auctionId],
    enabled: Boolean(scope.owner),
    initialPageParam: null as number | null,
    queryFn: async ({ signal, pageParam }): Promise<components["schemas"]["BidPage"]> => {
      const { data } = await auctionClient(scope).GET("/api/v1/auctions/{auctionId}/bids", {
        params: {
          path: { auctionId },
          query: { size: 20, ...(pageParam != null && { beforeAmount: pageParam }) },
        },
        signal,
        cache: "no-store",
      });
      if (!data) throw new Error("未收到出价记录。");
      return data;
    },
    getNextPageParam: (page) => page.nextBeforeAmount,
  });
  if (query.isPending) return <ReaderSkeleton />;
  if (query.isError && !query.data)
    return <QueryError error={query.error} retry={() => void query.refetch()} />;
  const bids = query.data?.pages.flatMap((page) => page.items ?? []) ?? [];
  return (
    <div className="grid min-w-0 gap-4">
      {bids.length ? (
        <BidList bids={bids} session={session} />
      ) : (
        <BrowseEmpty title="本场暂无出价记录">
          <Button
            variant="ghost"
            className="rounded-full bg-surface-subtle text-primary"
            onClick={() => void query.refetch()}
          >
            刷新记录
          </Button>
        </BrowseEmpty>
      )}
      {query.isError ? (
        <QueryError
          error={query.error}
          retry={() => void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch())}
        />
      ) : (
        query.hasNextPage && (
          <Button
            variant="ghost"
            className="rounded-full bg-surface-subtle text-primary"
            disabled={query.isFetching}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? "正在加载…" : "加载更多出价"}
          </Button>
        )
      )}
    </div>
  );
}
