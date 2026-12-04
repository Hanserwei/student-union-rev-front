import { queryOptions } from "@tanstack/react-query";
import { adminClient, publicClient } from "../../../lib/clients";

export const adminProbeOptions = queryOptions({
  queryKey: ["probe", "admin"],
  queryFn: async ({ signal }) => {
    const { response } = await adminClient.fetch.GET("/api/v1/admin/regions/stats", { signal });
    return { status: response.status, requestId: response.headers.get("X-Request-Id") };
  },
  staleTime: 0,
});

export const publicProbeOptions = queryOptions({
  queryKey: ["probe", "public"],
  queryFn: async ({ signal }) => {
    const { response } = await publicClient.fetch.GET("/api/v1/public/ping", { signal });
    return { status: response.status, requestId: response.headers.get("X-Request-Id") };
  },
});
