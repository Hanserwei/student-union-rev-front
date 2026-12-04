import { Card } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import type { ReactElement } from "react";
import { TraceId } from "../../../lib/trace-id";
import { regionOptions } from "../api/probes";
import { ProbeError } from "./probe-error";
import { ProbeStatus } from "./probe-status";

interface RegionsProbeProps {
  city: string | undefined;
  onCityChange: (city: string | undefined) => void;
}

export function RegionsProbe({ city, onCityChange }: RegionsProbeProps): ReactElement {
  const regions = useQuery(regionOptions(city));
  const cities = regions.data?.body?.cities ?? [];
  return (
    <Card className="probe-card">
      <div className="flex items-center justify-between">
        <span className="probe-icon">
          <MapPin aria-hidden="true" size={23} />
        </span>
        <ProbeStatus status={regions.status} />
      </div>
      <div>
        <h2>城市路由</h2>
        <code className="endpoint">GET /api/v1/public/regions</code>
      </div>
      <div className="probe-details">
        <label htmlFor="city-context" className="detail-label">
          城市上下文
        </label>
        <select
          id="city-context"
          value={city ?? ""}
          onChange={(event) => onCityChange(event.target.value || undefined)}
        >
          <option value="">跟随域名</option>
          {city && !cities.some((item) => item.cityCode === city) && (
            <option value={city}>{city}</option>
          )}
          {cities.flatMap((item) =>
            item.cityCode
              ? [
                  <option key={item.cityCode} value={item.cityCode}>
                    {item.name ?? item.cityCode}
                  </option>,
                ]
              : [],
          )}
        </select>
        {regions.isError ? (
          <ProbeError error={regions.error} />
        ) : (
          <dl>
            <dt>当前城市</dt>
            <dd>
              {regions.data?.body?.currentCity?.name ??
                regions.data?.body?.currentCity?.cityCode ??
                "—"}
            </dd>
            <dt>X-Request-Id</dt>
            <dd>{regions.data?.requestId ? <TraceId value={regions.data.requestId} /> : "—"}</dd>
          </dl>
        )}
      </div>
    </Card>
  );
}
