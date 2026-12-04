import { type BrowserContext, expect } from "@playwright/test";
import type { components } from "../../packages/api-client/src/generated/schema";
import { memberId } from "./console-content";

type S = components["schemas"];
const auctionId = "4d334907-4730-4285-9d08-f1d12532ce48";
const ledgerId = "52270746-b7df-487c-9cd4-727d1794af9f";
const auction = {
  auctionId,
  title: "冬季工兵资格场",
  status: "ACTIVE",
  bidCount: 1,
  version: 2,
  startsAt: "2026-01-01T00:00:00Z",
  effectiveEndsAt: "2099-01-01T00:00:00Z",
} satisfies S["AdminAuctionSummary"];
const accountPath = `/incentives/accounts/${memberId}`;

export async function consoleOperations(context: BrowserContext): Promise<void> {
  let bookedKey: string | undefined;
  let lostResponse = true;
  await context.route("**/api/v1/admin/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.slice("/api/v1/admin".length);
    expect(request.headers()["x-city-code"]).toBeUndefined();
    if (path === accountPath)
      return route.fulfill({
        json: {
          availablePoints: bookedKey ? 65 : 40,
          frozenPoints: 0,
          reputationScore: 5,
          approvedReportCount: 1,
          version: bookedKey ? 4 : 3,
          userId: memberId,
        } satisfies S["AdminAccountSnapshot"],
      });
    if (path === `${accountPath}/adjustments`) {
      expect(request.headers()["x-xsrf-token"]).toBe("console-session");
      const command: S["AdjustmentRequest"] = request.postDataJSON();
      expect(command).toMatchObject({
        kind: "POINTS",
        direction: "CREDIT",
        amount: 25,
        reason: "核对活动发放记录",
      });
      expect(command.idempotencyKey).toMatch(/^[\da-f-]{36}$/);
      if (bookedKey) expect(command.idempotencyKey).toBe(bookedKey);
      bookedKey = command.idempotencyKey;
      // 首次写入模拟已入账但回执丢失，原键重试返回同一分录。
      if (lostResponse) {
        lostResponse = false;
        return route.abort("connectionreset");
      }
      return route.fulfill({
        status: 201,
        json: {
          ledgerEntryId: ledgerId,
          userId: memberId,
          balanceBefore: 40,
          balanceAfter: 65,
          amount: 25,
          kind: "POINTS",
          direction: "CREDIT",
        } satisfies S["AdjustmentReceipt"],
      });
    }
    if (path === `${accountPath}/points-ledger`)
      return route.fulfill({
        json: {
          items: bookedKey
            ? [
                {
                  id: ledgerId,
                  description: "已核对活动积分",
                  availableDelta: 25,
                  availableBalanceAfter: 65,
                  frozenDelta: 0,
                  frozenBalanceAfter: 0,
                },
              ]
            : [],
          totalElements: Number(Boolean(bookedKey)),
        } satisfies S["PageResultPointsLedgerEntry"],
      });
    if (path === `${accountPath}/reputation-events`)
      return route.fulfill({ json: { items: [], totalElements: 0 } });
    if (path === "/auctions")
      return route.fulfill({ json: { items: [auction], totalElements: 1 } });
    if (path === `/auctions/${auctionId}`)
      return route.fulfill({
        json: {
          ...auction,
          heldCount: 1,
          refundedCount: 0,
          totalExtendedSeconds: 0,
          heldPointsTotal: 200,
        } satisfies S["AdminAuctionDetail"],
      });
    if (path === `/auctions/${auctionId}/bids`)
      return route.fulfill({
        json: {
          items: [
            {
              bidAmount: 200,
              incrementalFreezeAmount: 200,
              triggeredExtensionSeconds: 0,
              userId: memberId,
              displayName: "刘云",
            } satisfies S["AdminAuctionBid"],
          ],
          totalElements: 1,
        },
      });
    if (path === `/auctions/${auctionId}/holds`)
      return route.fulfill({
        json: {
          items: [
            {
              highestBidAmount: 200,
              frozenPoints: 200,
              userId: memberId,
              settlementState: "HELD",
            } satisfies S["AdminAuctionHold"],
          ],
          totalElements: 1,
        },
      });
    if (path === "/media/jobs") {
      const match =
        url.searchParams.get("status") === "FAILED" && url.searchParams.get("cityCode") === "cd";
      return route.fulfill({
        json: {
          items: match
            ? [
                {
                  jobId: "0ba1999d-2a57-4129-8e74-b65783dad95c",
                  cityCode: "cd",
                  attempts: 3,
                  maxAttempts: 3,
                  status: "FAILED",
                  lastError: "校验失败",
                } satisfies S["MediaJobSummary"],
              ]
            : [],
          totalElements: Number(match),
        },
      });
    }
    if (path === "/system/events/incomplete") {
      const match =
        url.searchParams.get("eventType") === "SpeechSampled" &&
        url.searchParams.get("status") === "FAILED";
      return route.fulfill({
        json: {
          items: match
            ? [
                {
                  id: "90321194-87a2-436d-9383-81003663881e",
                  status: "FAILED",
                  eventType: "SpeechSampled",
                  listenerId: "rankingListener",
                  completionAttempts: 2,
                } satisfies S["PublicationMetadata"],
              ]
            : [],
          totalElements: Number(match),
        },
      });
    }
    return route.fallback();
  });
}
