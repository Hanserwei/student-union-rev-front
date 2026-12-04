import type { components } from "@student-union/api-client";
import { cleanup } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";
import { setCityCode } from "../../src/lib/city";

export const listing = {
  age: 26,
  displayCode: "CD-101",
  stageName: "江岸",
  realShotCount: 6,
  verifiedBadge: true,
  availabilityStatus: "OPEN",
  publicVerifiedOn: null,
  heightCm: null,
  weightDescription: null,
  cupDescription: " ",
  media: [],
  contacts: [
    {
      available: false,
      channel: "官方邮箱",
      displayLabel: "邮箱",
      externalUrl: null,
      sortOrder: 1,
    },
    {
      available: true,
      channel: "站点",
      displayLabel: "公开站点",
      externalUrl: "https://example.org/contact",
      sortOrder: 2,
    },
  ],
} satisfies components["schemas"]["ListingDetailResponse"];

export const detailPath = "*/api/v1/public/listings/:displayCode";
export const reportsPath = "*/api/v1/public/listings/:displayCode/reports";
export const legacyPath = "*/api/v1/public/listings/legacy/:cityCode/:displayCode";

export function detailServer(): ReturnType<typeof setupServer> {
  const server = setupServer(
    http.get("*/api/v1/me", () => new HttpResponse(null, { status: 401 })),
    http.get(detailPath, () => HttpResponse.json(listing)),
    http.get(reportsPath, () =>
      HttpResponse.json({
        items: [],
        totalElements: 0,
      } satisfies components["schemas"]["PageResultPublicReportSummary"]),
    ),
  );
  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  afterEach(() => {
    cleanup();
    setCityCode(undefined);
    server.resetHandlers();
  });
  afterAll(() => server.close());
  return server;
}
