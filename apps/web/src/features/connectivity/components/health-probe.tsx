import { Card } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Activity } from "lucide-react";
import type { ReactElement } from "react";
import { TraceId } from "../../../lib/trace-id";
import { pingOptions } from "../api/probes";
import { ProbeError } from "./probe-error";
import { ProbeStatus } from "./probe-status";

export function HealthProbe({ city }: { city: string | undefined }): ReactElement {
  const ping = useQuery(pingOptions(city));
  return (
    <Card className="probe-card">
      <div className="flex items-center justify-between">
        <span className="probe-icon">
          <Activity aria-hidden="true" size={23} />
        </span>
        <ProbeStatus status={ping.status} />
      </div>
      <div>
        <h2>服务状态</h2>
        <code className="endpoint">GET /api/v1/public/ping</code>
      </div>
      <div className="probe-details">
        {ping.isError ? (
          <ProbeError error={ping.error} />
        ) : (
          <dl>
            <dt>服务名称</dt>
            <dd>{ping.data?.body?.service ?? "—"}</dd>
            <dt>服务返回的城市</dt>
            <dd>{ping.data?.body?.cityCode ?? "—"}</dd>
            <dt>X-Request-Id</dt>
            <dd>{ping.data?.requestId ? <TraceId value={ping.data.requestId} /> : "—"}</dd>
          </dl>
        )}
      </div>
    </Card>
  );
}
