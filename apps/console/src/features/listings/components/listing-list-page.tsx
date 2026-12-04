import { Button, Input, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { catalogPageCount, publishLabels } from "../../../lib/catalog-search";
import { CatalogSelect, selectOptions } from "../../../lib/catalog-select";
import { DataTable } from "../../../lib/data-table";
import { ProblemNotice } from "../../../lib/problem-notice";
import { StatusBadge } from "../../../lib/status-badge";
import { listingOptions, listingStatsOptions } from "../api/queries";
import {
  availabilityLabels,
  complianceLabels,
  listingFilterFields,
  listingSearch,
} from "../schemas/search";
import { DistrictField } from "./district-field";

const route = getRouteApi("/admin/listings/");
export function ListingListPage(): ReactElement {
  const search = route.useSearch(),
    navigate = route.useNavigate();
  const set = (patch: Partial<typeof search>) =>
    void navigate({ search: { ...search, page: 0, ...patch }, replace: true });
  const {
    q,
    cityCode,
    districtId,
    publishStatus,
    complianceStatus,
    availabilityStatus,
    page,
    size,
  } = search;
  const list = useQuery(
    listingOptions({
      q: q || null,
      cityCode: cityCode || null,
      districtId: districtId || null,
      publishStatus: publishStatus || null,
      complianceStatus: complianceStatus || null,
      availabilityStatus: availabilityStatus || null,
      page,
      size,
    }),
  );
  const stats = useQuery(listingStatsOptions(cityCode));
  const reset = () => void navigate({ search: listingSearch.parse({}) });
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">车库档案</h1>
        <Link
          className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground"
          to="/admin/listings/new"
          search={{ cityCode }}
        >
          新建档案
        </Link>
      </div>
      {stats.isPending ? (
        <Skeleton className="h-14" />
      ) : stats.isError ? (
        <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        stats.data && (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["全部档案", stats.data.totalListings],
              ["已发布", stats.data.publishedListings],
              ["待核验", stats.data.pendingComplianceListings],
              ["营业中", stats.data.openAvailabilityListings],
            ].map(([key, value]) => (
              <div key={key} className="rounded-md border border-border bg-card p-3">
                <dt className="text-xs text-muted-foreground">{key}</dt>
                <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )
      )}
      <div className="grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-3 lg:grid-cols-4">
        <CatalogCityField
          filter
          value={cityCode}
          onChange={(v) => set({ cityCode: v, districtId: "" })}
        />
        <DistrictField
          filter
          cityCode={cityCode}
          value={districtId}
          onChange={(v) => set({ districtId: v })}
        />
        <CatalogSelect
          label="发布状态"
          value={publishStatus}
          options={selectOptions(publishLabels, "全部状态")}
          onChange={(v) => set({ publishStatus: listingFilterFields.shape.publishStatus.parse(v) })}
        />
        <CatalogSelect
          label="核验状态"
          value={complianceStatus}
          options={selectOptions(complianceLabels, "全部状态")}
          onChange={(v) =>
            set({ complianceStatus: listingFilterFields.shape.complianceStatus.parse(v) })
          }
        />
        <CatalogSelect
          label="营业状态"
          value={availabilityStatus}
          options={selectOptions(availabilityLabels, "全部状态")}
          onChange={(v) =>
            set({ availabilityStatus: listingFilterFields.shape.availabilityStatus.parse(v) })
          }
        />
        <label htmlFor="listing-search" className="grid gap-1 text-sm">
          编号或花名
          <Input
            defaultValue={q}
            key={q}
            id="listing-search"
            type="search"
            onBlur={(e) => {
              if (e.currentTarget.value !== q) set({ q: e.currentTarget.value.trim() });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        </label>
        <Button className="self-end justify-self-start" variant="outline" onClick={reset}>
          清空筛选
        </Button>
      </div>
      <DataTable
        rows={list.data?.items ?? []}
        rowKey={(r) => r.id ?? r.displayCode ?? ""}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        onReset={reset}
        emptyText="没有符合条件的档案"
        pagination={{
          page,
          size,
          totalPages: catalogPageCount(list.data?.totalElements ?? 0, size),
          onChange: (page, size) => set({ page, size }),
        }}
        columns={[
          {
            header: "档案编号",
            cell: (r) =>
              r.id ? (
                <Link
                  className="font-mono text-primary underline"
                  to="/admin/listings/$listingId"
                  params={{ listingId: r.id }}
                  search={{ cityCode: r.cityCode ?? cityCode }}
                >
                  {r.displayCode ?? r.id}
                </Link>
              ) : (
                r.displayCode
              ),
          },
          { header: "花名", cell: (r) => r.stageName },
          { header: "城市", cell: (r) => r.cityCode },
          { header: "地标", cell: (r) => r.landmark },
          {
            header: "发布状态",
            cell: (r) => <StatusBadge labels={publishLabels} value={r.publishStatus} />,
          },
          {
            header: "核验状态",
            cell: (r) => <StatusBadge labels={complianceLabels} value={r.complianceStatus} />,
          },
          {
            header: "营业状态",
            cell: (r) => <StatusBadge labels={availabilityLabels} value={r.availabilityStatus} />,
          },
        ]}
      />
    </div>
  );
}
