import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { cityFixture, districtFixture, operationsServer } from "./operations-server";

export function regionServer(): ReturnType<typeof operationsServer> {
  const server = operationsServer();
  beforeEach(() => {
    server.use(
      http.get("*/api/v1/admin/regions/stats", () =>
        HttpResponse.json({
          enabledCities: 1,
          totalCities: 1,
          enabledDistricts: 1,
          totalDistricts: 1,
        }),
      ),
      http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([cityFixture])),
      http.get("*/api/v1/admin/regions/cities/cd/districts", () =>
        HttpResponse.json([districtFixture]),
      ),
    );
  });
  return server;
}
