import type { components } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";
import { DICTIONARY_STALE_TIME, publicQuery } from "../../../lib/public-api";

export function regionsOptions(
  city: string | undefined,
): UseQueryOptions<components["schemas"]["RegionPanel"]> {
  return publicQuery(
    city,
    ["regions"],
    (client, signal) => client.GET("/api/v1/public/regions", { signal }),
    DICTIONARY_STALE_TIME,
  );
}

export function districtsOptions(
  city: string | undefined,
): UseQueryOptions<components["schemas"]["DistrictSummary"][]> {
  return publicQuery(
    city,
    ["districts"],
    (client, signal) => client.GET("/api/v1/public/regions/current/districts", { signal }),
    DICTIONARY_STALE_TIME,
  );
}

export function noticesOptions(
  city: string | undefined,
): UseQueryOptions<components["schemas"]["NoticeView"][]> {
  return publicQuery(city, ["active-notices"], (client, signal) =>
    client.GET("/api/v1/public/notices/active", { signal }),
  );
}
