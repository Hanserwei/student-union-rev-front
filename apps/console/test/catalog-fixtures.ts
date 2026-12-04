import type { components } from "@student-union/api-client";
import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { cityFixture, districtFixture, operationsServer } from "./operations-server";

type Schema = components["schemas"];
export const listingFixture = {
  id: "231073a3-bdb9-473b-9ab1-6c8dc951a295",
  cityCode: "cd",
  districtId: districtFixture.id,
  displayCode: "CD-012",
  stageName: "青岚",
  availabilityStatus: "OPEN",
  complianceStatus: "VERIFIED",
  publishStatus: "PUBLISHED",
  verifiedBadge: true,
  version: 3,
} satisfies Schema["AdminListingDetail"];
export const collectionFixture = {
  id: "921073a3-bdb9-473b-9ab1-6c8dc951a294",
  cityCode: "cd",
  title: "本周精选",
  slug: "weekly",
  ruleMode: "HYBRID",
  sortOrder: 1,
  version: 7,
  publishStatus: "DRAFT",
  tagIds: [],
  manualListings: [],
} satisfies Schema["AdminCollectionDetail"];
export function catalogServer(): ReturnType<typeof operationsServer> {
  const server = operationsServer();
  beforeEach(() =>
    server.use(
      http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([cityFixture])),
      http.get("*/api/v1/admin/regions/cities/cd/districts", () =>
        HttpResponse.json([districtFixture]),
      ),
      http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([])),
      http.get("*/api/v1/admin/listings/stats", () =>
        HttpResponse.json({
          totalListings: 1,
          publishedListings: 1,
          pendingComplianceListings: 0,
          openAvailabilityListings: 1,
        }),
      ),
      http.get("*/api/v1/admin/listings", () =>
        HttpResponse.json({ items: [listingFixture], totalElements: 1 }),
      ),
      http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () =>
        HttpResponse.json(listingFixture),
      ),
      http.get(`*/api/v1/admin/collections/${collectionFixture.id}`, () =>
        HttpResponse.json(collectionFixture),
      ),
    ),
  );
  return server;
}
