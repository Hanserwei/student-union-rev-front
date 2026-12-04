import type { components } from "@student-union/api-client";
import { cleanup } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

export function contentServer(): ReturnType<typeof setupServer> {
  const server = setupServer(
    http.get("*/api/v1/me", () => new HttpResponse(null, { status: 401 })),
    http.get("*/api/v1/public/regions", () =>
      HttpResponse.json({
        currentCity: { cityCode: "cd", name: "成都" },
        cities: [],
      } satisfies components["schemas"]["RegionPanel"]),
    ),
  );
  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  afterEach(() => {
    cleanup();
    server.resetHandlers();
  });
  afterAll(() => server.close());
  return server;
}
