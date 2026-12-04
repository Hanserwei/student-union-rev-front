import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { TraceId } from "../../../lib/trace-id";

export function ConnectivityPage(): ReactElement {
  const ping = useQuery(
    publicQuery(useCityCode(), ["ping"], async (client, signal) => {
      const { data, response } = await client.GET("/api/v1/public/ping", { signal });
      return {
        data: {
          service: data?.service,
          city: data?.cityCode,
          requestId: response.headers.get("X-Request-Id"),
        },
      };
    }),
  );
  return (
    <section className="grid gap-3 rounded-xl border border-border bg-card p-4">
      <h1 className="text-xl font-semibold">连接检测</h1>
      {ping.isPending && <Skeleton className="h-12" />}
      {ping.isError && <QueryError error={ping.error} retry={() => void ping.refetch()} />}
      {ping.data && (
        <>
          <p>{[ping.data.service, ping.data.city].filter(Boolean).join(" · ")}</p>
          {ping.data.requestId && <TraceId value={ping.data.requestId} />}
          <Button variant="outline" onClick={() => void ping.refetch()}>
            重新检测
          </Button>
        </>
      )}
    </section>
  );
}
