import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { catalogPageCount, catalogPageSearch, publishLabels } from "../../../lib/catalog-search";
import { CatalogSelect, selectOptions } from "../../../lib/catalog-select";
import { DataTable } from "../../../lib/data-table";
import { collectionOptions } from "../api/collections";
import { modeLabels } from "../schemas/collection-form";

const route = getRouteApi("/admin/collections/");
export function CollectionListPage(): ReactElement {
  const search = route.useSearch(),
    navigate = route.useNavigate();
  const set = (s: Partial<typeof search>) =>
    void navigate({ search: { ...search, page: 0, ...s }, replace: true });
  const { cityCode, publishStatus, page, size } = search;
  const list = useQuery(
    collectionOptions({
      cityCode: cityCode || null,
      publishStatus: publishStatus || null,
      page,
      size,
    }),
  );
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">专区管理</h1>
        <Link
          className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground"
          to="/admin/collections/new"
          search={{ cityCode }}
        >
          新建专区
        </Link>
      </div>
      <div className="grid gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-3">
        <CatalogCityField filter value={cityCode} onChange={(v) => set({ cityCode: v })} />
        <CatalogSelect
          label="发布状态"
          value={publishStatus}
          options={selectOptions(publishLabels, "全部状态")}
          onChange={(s) => set({ publishStatus: catalogPageSearch.shape.publishStatus.parse(s) })}
        />
      </div>
      <DataTable
        rows={list.data?.items ?? []}
        rowKey={(r) => r.id ?? r.slug ?? ""}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        onReset={() => void navigate({ search: {} })}
        emptyText="没有符合条件的专区"
        pagination={{
          page,
          size,
          totalPages: catalogPageCount(list.data?.totalElements ?? 0, size),
          onChange: (page, size) => set({ page, size }),
        }}
        columns={[
          {
            header: "专区名称",
            cell: (r) =>
              r.id ? (
                <Link
                  className="text-primary underline"
                  to="/admin/collections/$collectionId"
                  params={{ collectionId: r.id }}
                  search={{ cityCode: r.cityCode ?? cityCode }}
                >
                  {r.title ?? r.slug}
                </Link>
              ) : (
                r.title
              ),
          },
          { header: "城市", cell: (r) => r.cityCode },
          { header: "路径", cell: (r) => r.slug },
          { header: "选档方式", cell: (r) => (r.ruleMode ? modeLabels[r.ruleMode] : "—") },
          {
            header: "发布状态",
            cell: (r) => (r.publishStatus ? publishLabels[r.publishStatus] : "—"),
          },
          { header: "排序", cell: (r) => r.sortOrder },
        ]}
      />
    </div>
  );
}
