import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Ticket } from "lucide-react";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { lobbyOptions } from "../api/queries";
import { useAuctionScope } from "../hooks/use-auction-scope";
import { lobbyTabs } from "../schemas/auction-search";
import { AuctionCard } from "./auction-card";
import { AuctionSkeleton } from "./auction-skeleton";
import { AuctionTabs } from "./auction-tabs";

const route = getRouteApi("/auctions/");
export function AuctionLobby(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const query = useQuery(lobbyOptions(useAuctionScope(), search));
  const { page, size, tab } = search;
  const list = query.data?.data;
  function onPage(page: number): void {
    void navigate({ search: { ...search, page } });
  }
  return (
    <section aria-label="积分竞拍" className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">竞拍大厅</h1>
        <Link
          to="/me/auctions"
          search={{ tab: "ALL", page: 0, size: 20 }}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-subtle px-3 text-sm font-medium text-primary active:bg-muted"
        >
          <Ticket size={17} />
          我的参拍
        </Link>
      </div>
      <AuctionTabs
        labels={lobbyTabs}
        value={tab}
        onChange={(tab) => void navigate({ search: { tab, page: 0, size } })}
      />
      {query.isPending ? (
        <AuctionSkeleton />
      ) : query.isError ? (
        <QueryError error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          {list?.items?.length ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {list.items.map((session) => (
                <li className="min-w-0" key={session.id ?? session.title}>
                  <AuctionCard session={session} serverOffsetMs={query.data.serverOffsetMs} />
                </li>
              ))}
            </ul>
          ) : (
            <BrowseEmpty title="暂无符合条件的场次">
              <Button
                variant="outline"
                onClick={() =>
                  page || tab !== "ALL"
                    ? void navigate({ search: { tab: "ALL", page: 0, size } })
                    : void query.refetch()
                }
              >
                {page || tab !== "ALL" ? "查看全部场次" : "刷新场次"}
              </Button>
            </BrowseEmpty>
          )}
          <Pagination page={page} size={size} total={list?.totalElements ?? 0} onPage={onPage} />
        </>
      )}
    </section>
  );
}
