import type { components } from "@student-union/api-client";
import { cleanup } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, expect } from "vitest";

export function operationsServer(): ReturnType<typeof setupServer> {
  const server = setupServer(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        roles: ["ADMIN"],
        favoriteCount: 0,
      } satisfies components["schemas"]["MyAccount"]),
    ),
  );
  const unexpectedCityHeaders: string[] = [];
  beforeAll(() => {
    server.events.on("request:start", ({ request }) => {
      const { pathname } = new URL(request.url);
      if (pathname.startsWith("/api/v1/admin/") && request.headers.has("X-City-Code")) {
        unexpectedCityHeaders.push(`${request.method} ${pathname}`);
      }
    });
    server.listen({ onUnhandledFrame: "error" });
  });
  beforeEach(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: jsdom 用可读 CSRF Cookie 模拟已预热的浏览器会话。
    document.cookie = "XSRF-TOKEN=console-test; path=/";
  });
  afterEach(() => {
    cleanup();
    server.resetHandlers();
    expect(unexpectedCityHeaders.splice(0), "管理端请求携带了 X-City-Code").toEqual([]);
  });
  afterAll(() => server.close());
  return server;
}
export const cityFixture = {
  code: "cd",
  name: "成都",
  siteDomain: "cd.example.org",
  supportContactUrl: null,
  sortOrder: 0,
  enabled: true,
  version: 3,
  districtCount: 1,
} satisfies components["schemas"]["AdminCity"];
export const districtFixture = {
  id: "28419279-37b4-4412-9dd5-a34572995281",
  code: "jinjiang",
  cityCode: "cd",
  name: "锦江区",
  enabled: true,
  sortOrder: 0,
  version: 7,
} satisfies components["schemas"]["AdminDistrict"];
