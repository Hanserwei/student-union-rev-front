import type { components } from "@student-union/api-client";
import {
  Button,
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  Skeleton,
} from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { lazy, type ReactElement, Suspense, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { QueryError } from "../../../lib/query-error";
import { filtersOptions } from "../api/browse-options";
import { type GarageSearch, sortLabels } from "../schemas/browse";
import { ChoiceDrawer } from "./choice-drawer";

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
  districts,
  onChange,
}: {
  search: GarageSearch;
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
  const count =
    Number(Boolean(search.districtId)) +
    Number(Boolean(search.availability)) +
    Number(Boolean(search.quickTagCode)) +
    (search.tagIds?.length ?? 0);
  function patch(value: Partial<GarageSearch>): void {
    onChange({ ...search, ...value, page: 0 });
  }

  return (
    <div className="sticky top-[calc(3.25rem+env(safe-area-inset-top))] z-20 -mx-3.5 border-y border-border/70 bg-background/95 px-3.5 backdrop-blur-md sm:-mx-6 sm:px-6">
      <section
        aria-label="车库筛选"
        className="scrollbar-none flex items-center gap-2 overflow-x-auto py-2"
      >
        <ChoiceDrawer
          title="排序方式"
          options={sortOptions}
          value={search.sort}
          onSelect={(sort) => patch({ sort })}
        />
        <ChoiceDrawer
          title="选择行政区"
          options={districtOptions}
          value={search.districtId ?? ""}
          onSelect={(id) => patch({ districtId: id || undefined })}
        />
        <Drawer open={advanced} onOpenChange={setAdvanced}>
          <DrawerTrigger
            render={
              <Button
                variant={count ? "default" : "outline"}
                className="min-h-11 rounded-full px-3"
              />
            }
          >
            <SlidersHorizontal aria-hidden size={14} />
            高级筛选
            {count > 0 && (
              <span className="rounded-full bg-primary-foreground px-1.5 py-0.5 text-[11px] tabular-nums text-primary">
                {count}
              </span>
            )}
          </DrawerTrigger>
          <DrawerContent className="mx-auto max-w-2xl">
            <DrawerTitle className="text-lg font-semibold">高级筛选</DrawerTitle>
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
                variant={search.quickTagCode === tag.code ? "default" : "outline"}
                className="min-h-11 rounded-full px-3"
                onClick={() =>
                  patch({ quickTagCode: search.quickTagCode === tag.code ? undefined : tag.code })
                }
              >
                {tag.name}
              </Button>
            ),
        )}
      </section>
      {filters.isError && <QueryError error={filters.error} retry={() => void filters.refetch()} />}
    </div>
  );
}
