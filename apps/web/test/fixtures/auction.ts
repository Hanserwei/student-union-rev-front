import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import type { setupServer } from "msw/node";

type Schemas = components["schemas"];
export const auctionId = "b61116ca-040f-45ee-bc85-0ed590bf3751";
export const detailPath = `/auctions/${auctionId}`;
export const detailApi = `*/api/v1${detailPath}`;
export const bidsApi = `${detailApi}/bids`;
export const clockDate = "2099-07-06T12:30:00Z";
export const session = {
  id: auctionId,
  title: "夏日会员资格",
  status: "ACTIVE",
  biddable: true,
  bidCount: 2,
  highestBidAmount: 95,
  minBidIncrement: 5,
  startingPrice: 80,
  effectiveEndsAt: "2099-07-06T12:30:35Z",
} satisfies Schemas["AuctionCard"];
export const eligibility = {
  canBid: true,
  telegramBound: true,
  availablePoints: 200,
  myFrozenPoints: 80,
  myHighestBid: 80,
  reputationScore: 3,
  minNextBidAmount: 100,
} satisfies Schemas["BidEligibility"];
export const detail = {
  session,
  eligibility,
  bids: [{ bidAmount: 95, bidder: { displayName: "河***" }, placedAt: "2099-07-06T12:29:00Z" }],
  totalExtendedSeconds: 20,
  remainingExtensionSeconds: 80,
  rules: {
    antiSnipingWindowSeconds: 45,
    extensionStepSeconds: 20,
    maxTotalExtensionSeconds: 100,
    minBidIncrement: 5,
    startingPrice: 80,
    rewardQualificationName: "夏日资格",
  },
  itemDescription: "会员资格说明",
  rulesText: "中标后联系工作人员。",
  noticeText: "请在领取期内联系。",
} satisfies Schemas["AuctionDetail"];

export function serveDetails(
  server: ReturnType<typeof setupServer>,
  response: () => Schemas["AuctionDetail"] = () => detail,
): void {
  server.use(
    http.get(detailApi, () =>
      HttpResponse.json(response(), { headers: { Date: new Date(clockDate).toUTCString() } }),
    ),
  );
}

export async function openBid(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole("button", { name: "我要出价" }));
  return screen.findByRole("dialog", { name: "确认竞拍出价" });
}
