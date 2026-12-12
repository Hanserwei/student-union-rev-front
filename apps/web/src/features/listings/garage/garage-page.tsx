import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { type ReactElement, type ReactNode, useEffect } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useCityCode } from "../../../lib/city";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { districtsOptions } from "../../regions";
import { listingsOptions } from "../api/browse-options";
import { ListingGrid } from "../cards/listing-grid";
import { ListingGridSkeleton } from "../cards/listing-grid-skeleton";
import type { GarageSearch } from "../schemas/browse";
import { FilterBar } from "./filter-bar";

const route = getRouteApi("/");

export function GaragePage({ children }: { children: ReactNode }): ReactElement {
  const search = route.useSearch();
  const city = useCityCode();
  const navigate = route.useNavigate();
  const districts = useQuery(districtsOptions(city));
  const districtId = search.districtId;
  const validDistrict = !districtId || districts.data?.some((item) => item.id === districtId);
  const query = useQuery({ ...listingsOptions(city, search), enabled: validDistrict === true });
  useEffect(() => {
    // 从其他页面切城后，浏览器历史仍可能携带旧城市的行政区。校验完成才允许列表使用此 ID。
    if (validDistrict === false) {
      void navigate({
        search: (previous) => ({ ...previous, districtId: undefined, page: 0 }),
        replace: true,
      });
    }
  }, [validDistrict, navigate]);
  const items = query.data?.items ?? [];
  const total = query.data?.totalElements ?? 0;
  const change = (next: GarageSearch): void => {
    void navigate({ search: next });
  };
  return (
    <div className="-mt-2 flex min-w-0 flex-col gap-2 sm:gap-3">
      {children}
      <FilterBar
        key={city ?? ""}
        search={search}
        total={query.isSuccess ? total : undefined}
        districts={districts.data}
        onChange={change}
      />
      {districts.isError && (
        <QueryError error={districts.error} retry={() => void districts.refetch()} />
      )}
      {districtId && districts.isError && !validDistrict ? (
        <Button
          variant="outline"
          onClick={() => change({ ...search, districtId: undefined, page: 0 })}
        >
          查看全部行政区
        </Button>
      ) : query.isPending ? (
        <ListingGridSkeleton />
      ) : query.isError ? (
        <QueryError error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          {items.length ? (
            <ListingGrid items={items} />
          ) : (
            <BrowseEmpty title="当前条件下暂无档案">
              <Button
                variant="outline"
                onClick={() => change({ sort: "TIME_DESC", page: 0, size: search.size })}
              >
                清空筛选条件
              </Button>
            </BrowseEmpty>
          )}
          <Pagination
            page={search.page}
            size={search.size}
            total={total}
            onPage={(page) => change({ ...search, page })}
          />
        </>
      )}
    </div>
  );
}
