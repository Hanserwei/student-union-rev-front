import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ListingCard, ListingGridSkeleton } from "../../listings";
import { memberKey, meQueryOptions } from "../api/session";
import { FavoriteButton } from "./favorite-button";
import { favoriteListOptions } from "./queries";

const route = getRouteApi("/me_/favorites");

export function FavoritesPage(): ReactElement {
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const session = useQuery(meQueryOptions());
  const owner = memberKey(session.data);
  const list = useQuery(favoriteListOptions(owner, page, size));
  const onPage = (next: number): void => {
    void navigate({ search: { page: next, size } });
  };
  if (session.isError)
    return <QueryError error={session.error} retry={() => void session.refetch()} />;
  if (session.data === null)
    return (
      <BrowseEmpty title="请登录后查看收藏">
        <Link
          to="/login"
          search={{ redirect: `/me/favorites?page=${page}&size=${size}` }}
          className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground active:brightness-90"
        >
          前往登录
        </Link>
      </BrowseEmpty>
    );
  if (list.isError) return <QueryError error={list.error} retry={() => void list.refetch()} />;
  if (list.isPending) return <ListingGridSkeleton />;
  const items = list.data.items ?? [];
  return (
    <section aria-label="我的收藏" className="space-y-4">
      <header className="flex items-center gap-2">
        <Star aria-hidden className="size-5 fill-primary-soft text-primary" />
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">我的收藏</h1>
        {list.data.totalElements != null && (
          <span className="ml-auto text-sm text-muted-foreground tabular-nums">
            共 {list.data.totalElements} 份档案
          </span>
        )}
      </header>
      {!items.length ? (
        <BrowseEmpty title={page ? "本页暂无收藏" : "还没有收藏档案"}>
          {page ? (
            <Button variant="outline" onClick={() => onPage(0)}>
              回到第一页
            </Button>
          ) : (
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground active:brightness-90"
            >
              去车库逛逛
            </Link>
          )}
        </BrowseEmpty>
      ) : (
        <ul aria-label="收藏档案" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {items.map((item) => (
            <li key={item.listingId ?? `${item.cityCode}/${item.displayCode}`} className="min-w-0">
              <ListingCard
                listing={item}
                city={item.cityCode}
                favoriteAction={
                  item.listingId &&
                  item.displayCode &&
                  item.cityCode && (
                    <FavoriteButton
                      listingId={item.listingId}
                      displayCode={item.displayCode}
                      city={item.cityCode}
                      owner={owner}
                      saved
                      ready
                    />
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} size={size} total={list.data.totalElements ?? 0} onPage={onPage} />
    </section>
  );
}
