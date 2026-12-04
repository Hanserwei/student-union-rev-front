import { Button, Card, Skeleton } from "@student-union/ui";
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
  const options = cities.data.filter((city) => city.cityCode);
  const current = reviewCity ? options.find((city) => city.cityCode === reviewCity) : options[0];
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
      <label className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <MapPin aria-hidden size={16} />
        工作城市
        <select
          value={current?.cityCode ?? ""}
          onChange={(e) => {
            const reviewCity = e.currentTarget.value;
            void navigate({
              to: path.startsWith("/review/reports") ? "/review/reports" : "/review/listings",
              search: { reviewCity },
            });
          }}
          className="min-h-9 rounded-md border border-input bg-card px-2 font-medium text-foreground"
        >
          {!current && (
            <option value="" disabled>
              选择授权站点
            </option>
          )}
          {options.map((city) => (
            <option key={city.cityCode} value={city.cityCode}>
              {city.name ?? city.cityCode}
            </option>
          ))}
        </select>
      </label>
      {current?.cityCode ? (
        <CityContext.Provider key={current.cityCode} value={current?.cityCode ?? ""}>
          <Outlet />
        </CityContext.Provider>
      ) : (
        <Card role="alert">当前账号没有此城市的审核授权，请选择有权限的工作城市。</Card>
      )}
    </div>
  );
}
