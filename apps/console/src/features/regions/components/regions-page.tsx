import { Badge, Button, Card, Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import {
  type City,
  changeCityStatus,
  cityOptions,
  regionStatsOptions,
  regionsKey,
} from "../api/regions";
import { CityEditor } from "./city-editor";
import { CityFilter } from "./city-filter";
import { DistrictPanel } from "./district-panel";

const route = getRouteApi("/admin/regions");
export function RegionsPage(): ReactElement {
  const { cityCode, districtCity } = route.useSearch();
  const navigate = route.useNavigate();
  const cache = useQueryClient();
  const cities = useQuery(cityOptions(cityCode));
  const stats = useQuery(regionStatsOptions);
  const [edit, setEdit] = useState<City | "new">();
  const [statusCity, setStatusCity] = useState<City>();
  const selected = cities.data?.find((c) => c.code === districtCity);
  async function refresh(): Promise<void> {
    await cache.invalidateQueries({ queryKey: regionsKey });
    setEdit(undefined);
  }
  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight">地区站点</h1>
        <Button onClick={() => setEdit("new")}>新建城市</Button>
      </header>
      {stats.isPending ? (
        <Skeleton className="h-10" />
      ) : stats.error ? (
        <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
          <span>
            启用站点{" "}
            <strong>
              {stats.data.enabledCities} / {stats.data.totalCities}
            </strong>
          </span>
          <span>
            启用行政区{" "}
            <strong>
              {stats.data.enabledDistricts} / {stats.data.totalDistricts}
            </strong>
          </span>
        </div>
      )}
      <div
        className={
          selected
            ? "grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,3fr)_minmax(19rem,2fr)]"
            : "grid min-w-0"
        }
      >
        <Card className="grid min-w-0 gap-3">
          <CityFilter
            key={cityCode ?? ""}
            cityCode={cityCode ?? ""}
            onChange={(value) => void navigate({ search: value ? { cityCode: value } : {} })}
          />
          <DataTable
            rows={cities.data ?? []}
            rowKey={(r) => r.code ?? r.siteDomain ?? ""}
            loading={cities.isPending}
            error={cities.error}
            onRetry={() => void cities.refetch()}
            emptyText="未找到城市站点。"
            onReset={() => void navigate({ search: {} })}
            columns={[
              {
                header: "城市",
                cell: (c) => (
                  <div>
                    {c.name}
                    <div className="font-mono text-xs text-muted-foreground">{c.code}</div>
                  </div>
                ),
              },
              { header: "域名", cell: (c) => c.siteDomain },
              {
                header: "状态",
                cell: (c) => (
                  <Badge variant={c.enabled ? "success" : "secondary"}>
                    {c.enabled ? "已启用" : "已停用"}
                  </Badge>
                ),
              },
              { header: "排序", cell: (c) => c.sortOrder },
              {
                header: "行政区",
                cell: (c) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!c.code}
                    onClick={() =>
                      void navigate({ search: (old) => ({ ...old, districtCity: c.code }) })
                    }
                  >
                    管理行政区（{c.districtCount}）
                  </Button>
                ),
              },
              {
                header: "操作",
                cell: (c) => (
                  <RowActions
                    label={c.name ?? c.code ?? "城市"}
                    disabled={!c.code}
                    items={[
                      { label: "编辑城市", onClick: () => setEdit(c) },
                      {
                        label: c.enabled ? "停用站点" : "启用站点",
                        destructive: c.enabled,
                        separatorBefore: true,
                        onClick: () => setStatusCity(c),
                      },
                    ]}
                  />
                ),
              },
            ]}
          />
        </Card>
        {selected?.code && (
          <DistrictPanel
            key={selected.code}
            cityCode={selected.code}
            cityName={selected.name ?? selected.code}
            onClose={() =>
              void navigate({ search: (old) => ({ ...old, districtCity: undefined }) })
            }
          />
        )}
      </div>
      {statusCity && (
        <ReasonDialog
          title={statusCity.enabled ? "停用站点" : "启用站点"}
          description={
            statusCity.enabled
              ? "停用后，本站点将退出公开城市列表。"
              : "启用后，本站点将对公众开放。"
          }
          onConfirm={async (reason) => {
            await changeCityStatus(statusCity, reason);
            await refresh();
          }}
          onDismiss={() => setStatusCity(undefined)}
          onRefresh={() => void refresh()}
        />
      )}
      {edit && (
        <CityEditor
          city={edit === "new" ? undefined : edit}
          onClose={() => setEdit(undefined)}
          onRefresh={refresh}
        />
      )}
    </div>
  );
}
