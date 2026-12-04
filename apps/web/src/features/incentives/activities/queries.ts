import type { components } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";
import { memberQuery } from "../../../lib/member-api";

export function activitiesOptions(
  owner: string | undefined,
  page: number,
  size: number,
): UseQueryOptions<components["schemas"]["PageResultActivityCard"]> {
  return memberQuery(owner, ["incentives", "activities", page, size], (client, signal) =>
    client.GET("/api/v1/me/incentives/activities", {
      params: { query: { page, size } },
      signal,
      cache: "no-store",
    }),
  );
}

export function activityOptions(
  owner: string | undefined,
  activityId: string,
): UseQueryOptions<components["schemas"]["ActivityDetail"]> {
  return memberQuery(owner, ["incentives", "activity", activityId], (client, signal) =>
    client.GET("/api/v1/me/incentives/activities/{activityId}", {
      params: { path: { activityId } },
      signal,
      cache: "no-store",
    }),
  );
}
