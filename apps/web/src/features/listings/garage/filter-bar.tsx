import type { components } from "@student-union/api-client";
import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  Skeleton,
} from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal, X } from "lucide-react";
import { lazy, type ReactElement, Suspense, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { filtersOptions } from "../api/browse-options";
import { type GarageSearch, sortLabels } from "../schemas/browse";
import { ChoiceDrawer } from "./choice-drawer";
import { filterCount, pillClass } from "./filter-display";

const AdvancedFilters = lazy(async () => ({
  default: (await import("./advanced-filters")).AdvancedFilters,
}));

const sortOptions = (Object.keys(sortLabels) as (keyof typeof sortLabels)[]).map((value) => ({
  value,
  label: sortLabels[value],
}));
type District = components["schemas"]["DistrictSummary"];

export function FilterBar({
  search,
  total,
  districts,
  onChange,
}: {
  search: GarageSearch;
  total: number | undefined;
  districts: District[] | undefined;
  onChange: (search: GarageSearch) => void;
}): ReactElement {
  const city = useCityCode();
  const filters = useQuery(filtersOptions(city));
  const [advanced, setAdvanced] = useState(false);
  const districtList: District[] = districts ?? filters.data?.districts ?? [];
  const districtOptions = [
    { value: "", label: "全部行政区" },
    ...districtList.flatMap((item) =>
      item.id && item.name ? [{ value: item.id, label: item.name }] : [],
    ),
  ];
  const count = filterCount(search);
  function patch(value: Partial<GarageSearch>): void {
    onChange({ ...search, ...value, page: 0 });
  }

  return (
    <section
      aria-label="车库筛选"
      className="sticky top-(--header-height) z-20 -mx-3.5 bg-background/90 px-3.5 max-sm:-mt-1 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:flex lg:items-center lg:gap-5 lg:py-2"
    >
      <div className="flex shrink-0 items-center justify-between gap-4">
        <div className="flex items-baseline gap-2">
          <h1 className="text-base font-semibold">车库</h1>
          {total != null && (
            <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
              共 {total} 份档案
            </span>
          )}
        </div>
        <ChoiceDrawer
          sort
          title="排序方式"
          options={sortOptions}
          value={search.sort}
          onSelect={(sort) => patch({ sort })}
        />
      </div>
      <div className="scrollbar-none -mx-3.5 flex snap-x scroll-px-3.5 items-center gap-2 overflow-x-auto overscroll-x-contain px-3.5 py-1 *:snap-start sm:mx-0 sm:scroll-px-0 sm:px-0 lg:ml-auto">
        <ChoiceDrawer
          title="选择行政区"
          options={districtOptions}
          value={search.districtId ?? ""}
          onSelect={(id) => patch({ districtId: id || undefined })}
        />
        <Drawer open={advanced} onOpenChange={setAdvanced}>
          <DrawerTrigger render={<Button variant="ghost" className={pillClass(count > 0)} />}>
            <SlidersHorizontal aria-hidden size={14} />
            高级筛选
            {count > 0 && (
              <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] leading-5 tabular-nums text-primary-foreground">
                {count}
              </span>
            )}
          </DrawerTrigger>
          <DrawerContent className="mx-auto max-w-2xl">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-lg font-semibold">高级筛选</DrawerTitle>
              <DrawerClose
                aria-label="关闭高级筛选"
                render={<Button variant="ghost" size="icon" />}
              >
                <X aria-hidden size={18} />
              </DrawerClose>
            </div>
            {filters.isPending ? (
              <Skeleton className="h-48" />
            ) : filters.isError ? (
              <QueryError error={filters.error} retry={() => void filters.refetch()} />
            ) : (
              <Suspense fallback={<Skeleton aria-label="正在加载筛选表单" className="h-48" />}>
                <AdvancedFilters
                  search={search}
                  districts={districtOptions}
                  groups={filters.data.groups ?? []}
                  onApply={(next) => {
                    setAdvanced(false);
                    onChange(next);
                  }}
                />
              </Suspense>
            )}
          </DrawerContent>
        </Drawer>
        {filters.data?.quickTags?.map(
          (tag) =>
            tag.code &&
            tag.name && (
              <Button
                key={tag.code}
                aria-pressed={search.quickTagCode === tag.code}
                variant="ghost"
                className={pillClass(search.quickTagCode === tag.code)}
                onClick={() =>
                  patch({ quickTagCode: search.quickTagCode === tag.code ? undefined : tag.code })
                }
              >
                <span className="truncate">{tag.name}</span>
              </Button>
            ),
        )}
      </div>
      {filters.isError && <QueryError error={filters.error} retry={() => void filters.refetch()} />}
    </section>
  );
}
