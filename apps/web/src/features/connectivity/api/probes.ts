import { type components, createWebClient } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";

interface ProbeSnapshot<T> {
  body: T | undefined;
  requestId: string | null;
}

export function pingOptions(
  city: string | undefined,
): UseQueryOptions<ProbeSnapshot<components["schemas"]["PingResponse"]>> {
  return {
    queryKey: ["probe", "ping", city ?? null],
    queryFn: async ({ signal }) => {
      // 捕获本次查询的城市，切换时仍在途的响应只能回到原城市的缓存。
      const { fetch } = createWebClient({ getCityCode: () => city });
      const { data, response } = await fetch.GET("/api/v1/public/ping", { signal });
      return { body: data, requestId: response.headers.get("X-Request-Id") };
    },
  };
}

export function regionOptions(
  city: string | undefined,
): UseQueryOptions<ProbeSnapshot<components["schemas"]["RegionPanel"]>> {
  return {
    queryKey: ["probe", "regions", city ?? null],
    queryFn: async ({ signal }) => {
      const { fetch } = createWebClient({ getCityCode: () => city });
      const { data, response } = await fetch.GET("/api/v1/public/regions", { signal });
      return { body: data, requestId: response.headers.get("X-Request-Id") };
    },
  };
}
