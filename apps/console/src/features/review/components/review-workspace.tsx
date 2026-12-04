import { Button, Card, Label, Select, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { citiesQuery } from "../api/review-client";
import { CityContext } from "./city-context";

const route = getRouteApi("/review");
export function ReviewWorkspace(): ReactElement {
  const cities = useQuery(citiesQuery);
  const { reviewCity } = route.useSearch();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  if (cities.isError)
    return <ProblemNotice error={cities.error} onRetry={() => void cities.refetch()} />;
  if (!cities.data) return <Skeleton aria-label="正在加载审核站点" className="h-20" />;
  const options = cities.data.flatMap((city) =>
    city.cityCode ? [{ value: city.cityCode, label: city.name ?? city.cityCode }] : [],
  );
  const current = reviewCity ? options.find((city) => city.value === reviewCity) : options[0];
  if (!options.length)
    return (
      <Card className="grid justify-items-start gap-3">
        <MapPin aria-hidden />
        <h1 className="font-semibold">暂无获准审核的启用站点</h1>
        <p className="text-sm text-muted-foreground">
          请联系管理员分配审核城市，授权后可刷新站点列表。
        </p>
        <Button variant="outline" onClick={() => void cities.refetch()}>
          刷新站点
        </Button>
      </Card>
    );
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-surface-elevated px-3 py-2 shadow-xs">
        <MapPin aria-hidden size={16} className="text-primary-soft-foreground" />
        <Label htmlFor="review-city">工作城市</Label>
        <Select
          id="review-city"
          value={current?.value ?? ""}
          placeholder="选择授权站点"
          options={options}
          className="w-auto min-w-32"
          onValueChange={(reviewCity) =>
            void navigate({
              to: path.startsWith("/review/reports") ? "/review/reports" : "/review/listings",
              search: { reviewCity },
            })
          }
        />
      </div>
      {current?.value ? (
        <CityContext.Provider key={current.value} value={current.value}>
          <Outlet />
        </CityContext.Provider>
      ) : (
        <Card role="alert">当前账号没有此城市的审核授权，请选择有权限的工作城市。</Card>
      )}
    </div>
  );
}
