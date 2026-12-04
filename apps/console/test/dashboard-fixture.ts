import { dashboardStats } from "../../../e2e/fixtures/console-statistics";

export { dashboardStats } from "../../../e2e/fixtures/console-statistics";

import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { cityFixture, operationsServer } from "./operations-server";

export function dashboardServer(): {
  server: ReturnType<typeof operationsServer>;
  calls: string[];
} {
  const server = operationsServer();
  const calls: string[] = [];
  beforeEach(() => {
    calls.length = 0;
    server.use(
      http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([cityFixture])),
      ...Object.entries(dashboardStats).map(([scope, stats]) =>
        http.get(`*/api/v1/admin/${scope}/stats`, ({ request }) => {
          calls.push(scope + new URL(request.url).search);
          return HttpResponse.json(stats);
        }),
      ),
    );
  });
  return { server, calls };
}
