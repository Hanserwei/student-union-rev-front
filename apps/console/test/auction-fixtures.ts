import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { operationsServer } from "./operations-server";

export const auctionId = "cfa11914-6198-4a24-b816-c3ba982e8791";
export const memberId = "427ff557-988b-4858-9430-72f84f97595b";
export const auctionPath = `/admin/auctions/${auctionId}`;
export const rules = {
  startingPrice: 200,
  minBidIncrement: 100,
  antiSnipingWindowSeconds: 60,
  extensionStepSeconds: 30,
  maxTotalExtensionSeconds: 300,
  rewardQualificationCode: "SAPPER",
  rewardQualificationName: "工兵",
} satisfies components["schemas"]["AuctionRules"];
export const detail = {
  auctionId,
  title: "夏季资格竞拍",
  status: "SCHEDULED",
  bidCount: 0,
  heldCount: 0,
  refundedCount: 0,
  totalExtendedSeconds: 0,
  version: 8,
  startsAt: "2099-01-01T09:00:00Z",
  scheduledEndsAt: "2099-01-01T12:00:00Z",
  effectiveEndsAt: "2099-01-01T12:00:00Z",
  rules,
} satisfies components["schemas"]["AdminAuctionDetail"];
export function auctionServer(): ReturnType<typeof operationsServer> {
  const server = operationsServer();
  beforeEach(() =>
    server.use(
      http.get(`*/api/v1/admin/auctions/${auctionId}`, () => HttpResponse.json(detail)),
      http.get("*/api/v1/admin/auctions/:id/bids", () =>
        HttpResponse.json({ items: [], totalElements: 0 }),
      ),
      http.get("*/api/v1/admin/auctions/:id/holds", () =>
        HttpResponse.json({ items: [], totalElements: 0 }),
      ),
    ),
  );
  return server;
}
export function setField(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
