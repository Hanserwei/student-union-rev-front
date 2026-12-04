import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import { readExactTotals } from "../../../lib/exact-totals";

export const incentiveStatsOptions = queryOptions({
  queryKey: ["console", "admin", "incentives", "stats"],
  queryFn: async ({ signal }) => {
    const { data } = await adminClient.fetch.GET("/api/v1/admin/incentives/stats", {
      signal,
      parseAs: "text",
    });
    return readExactTotals(
      "AdminIncentiveStats",
      data,
      "totalAvailablePoints",
      "totalFrozenPoints",
    );
  },
});
