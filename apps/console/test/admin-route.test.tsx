import type { components } from "@student-union/api-client";
import { cleanup, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { renderRoute } from "./render-route";

const server = setupServer(
  http.get("*/api/v1/public/ping", () =>
    HttpResponse.json({
      service: "Student Union API",
    } satisfies components["schemas"]["PingResponse"]),
  ),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

it("管理员进入探针时应显示未附带城市头的管理请求结果", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        roles: ["ADMIN"],
        favoriteCount: 0,
      } satisfies components["schemas"]["MyAccount"]),
    ),
    http.get("*/api/v1/admin/regions/stats", ({ request }) => {
      const id = request.headers.has("X-City-Code") ? "unexpected-city" : "admin-global";
      return HttpResponse.json(
        {
          totalCities: 1,
          enabledCities: 1,
          enabledDistricts: 1,
          totalDistricts: 1,
        } satisfies components["schemas"]["AdminRegionStats"],
        { headers: { "X-Request-Id": id } },
      );
    }),
  );

  await renderRoute("/admin-probe");

  expect(await screen.findByText("admin-global")).toBeDefined();
});

it("审核员直达管理探针时应回到带权限提示的首页", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        roles: ["REVIEWER"],
        favoriteCount: 0,
      } satisfies components["schemas"]["MyAccount"]),
    ),
  );

  await renderRoute("/admin-probe");

  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "当前会话没有管理员权限。",
  );
});
