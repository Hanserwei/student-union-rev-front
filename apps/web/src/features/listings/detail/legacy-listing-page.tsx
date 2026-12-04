import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { type ReactElement, useEffect, useState } from "react";
import { setCityCode, useCityCode } from "../../../lib/city";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";

const route = getRouteApi("/listings/legacy/$cityCode/$displayCode");

export function LegacyListingPage(): ReactElement {
  const { cityCode, displayCode } = route.useParams();
  const navigate = route.useNavigate();
  // 保存进入旧地址时的城市上下文，重定向切城时不重复请求已解析的旧地址。
  const currentCity = useCityCode();
  const [resolvingCity] = useState(currentCity);
  const query = useQuery(
    publicQuery(resolvingCity, ["legacy-listing", cityCode, displayCode], (client, signal) =>
      client.GET("/api/v1/public/listings/legacy/{cityCode}/{displayCode}", {
        params: { path: { cityCode, displayCode } },
        signal,
      }),
    ),
  );
  const resolvedCity = query.data?.cityCode;
  const canonical = query.data?.canonicalDisplayCode;
  useEffect(() => {
    if (resolvedCity && canonical) {
      // 旧地址的城市属于资源本身，解析成功后再切换，以便失败时保留原浏览上下文。
      setCityCode(resolvedCity);
      void navigate({
        to: "/listings/$displayCode",
        params: { displayCode: canonical },
        replace: true,
      });
    }
  }, [resolvedCity, canonical, navigate]);
  if (query.isError) return <QueryError error={query.error} retry={() => void query.refetch()} />;
  if (query.isSuccess && (!canonical || !resolvedCity))
    return (
      <div className="grid justify-items-start gap-3">
        <h1 className="font-semibold">此档案已下架或不存在</h1>
        <Button nativeButton={false} render={<Link to="/" />}>
          返回车库
        </Button>
      </div>
    );
  return (
    <div role="status" aria-label="正在解析旧档案地址" aria-busy="true">
      <Skeleton className="h-36 w-full rounded-xl" />
    </div>
  );
}
