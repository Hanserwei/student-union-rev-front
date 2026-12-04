import type { components } from "@student-union/api-client";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";

export const reportId = "11111111-1111-4111-8111-111111111111";
export const listingId = "22222222-2222-4222-8222-222222222222";
const assetId = "33333333-3333-4333-8333-333333333333";
export const listing = {
  id: listingId,
  displayCode: "CD-1",
  stageName: "春日",
  complianceStatus: "PENDING",
  verifiedBadge: false,
  version: 4,
} satisfies components["schemas"]["AdminListingDetail"];
export const report = {
  reportId,
  status: "PENDING_REVIEW",
  complianceStatus: "PENDING",
  pinned: false,
  anonymous: false,
  authorizedMediaBonus: false,
  guestSubmission: false,
  hasVerifiedEvidence: false,
  evidences: [{ assetId, processingStatus: "READY", sizeBytes: 12 }],
  version: 7,
} satisfies components["schemas"]["ReviewReportDetail"];
export function reviewServer(): ReturnType<typeof setupServer> {
  const server = setupServer(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        roles: ["REVIEWER"],
        favoriteCount: 0,
      } satisfies components["schemas"]["MyAccount"]),
    ),
    http.get("*/api/v1/review/cities", () =>
      HttpResponse.json([
        { cityCode: "cd", name: "成都" },
        { cityCode: "bj", name: "北京" },
      ] satisfies components["schemas"]["CitySummary"][]),
    ),
    http.get("*/api/v1/review/listings/:id", () => HttpResponse.json(listing)),
    http.get("*/api/v1/review/reports/:id", () => HttpResponse.json(report)),
    http.get("*/api/v1/review/reports/:id/events", () => HttpResponse.json([])),
  );
  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  beforeEach(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: jsdom 中模拟服务端签发和清除可读 CSRF Cookie。
    document.cookie = "XSRF-TOKEN=test; Path=/";
  });
  afterEach(() => {
    cleanup();
    server.resetHandlers();
    // biome-ignore lint/suspicious/noDocumentCookie: jsdom 中模拟服务端签发和清除可读 CSRF Cookie。
    document.cookie = "XSRF-TOKEN=; Max-Age=0; Path=/";
  });
  afterAll(() => server.close());
  return server;
}
export function confirmCompliance(): void {
  for (const name of ["已核验主体年满 18 周岁", "已确认内容合法", "已确认获得发布授权"])
    fireEvent.click(screen.getByRole("checkbox", { name }));
}
