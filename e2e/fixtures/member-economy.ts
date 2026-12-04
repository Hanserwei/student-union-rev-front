import { expect, type Route } from "@playwright/test";
import type { components } from "../../packages/api-client/src";

type Schema = components["schemas"];
const taskId = "50000000-0000-4000-8000-000000000001";
const auctionId = "60000000-0000-4000-8000-000000000001";
const badge = {
  name: "初露锋芒",
  code: "FIRST",
  tierLevel: 1,
  iconKey: "star",
  requiredReputation: 10,
  remainingReputation: 0,
  unlocked: true,
} satisfies Schema["BadgeProgress"];

export function memberEconomy(): (route: Route, path: string) => Promise<void> | undefined {
  let claimedAt: string | null = null;
  let available = 120;
  let frozen = 30;
  let highest = 40;
  let extended = 0;
  let endsAt = Date.now() + 55_000;
  const auctionPath = `/auctions/${auctionId}`;

  function summary(): Schema["IncentiveSummary"] {
    return {
      availablePoints: available,
      frozenPoints: frozen,
      totalPoints: available + frozen,
      reputationScore: claimedAt ? 17 : 15,
      unlockedBadgeCount: 1,
      totalBadgeCount: 1,
      currentBadge: badge,
      nextBadge: null,
    };
  }

  function task(): Schema["TaskView"] {
    return {
      id: taskId,
      title: "首次签到",
      description: "完成当天的会员签到。",
      rewardPoints: 20,
      rewardReputation: 2,
      currentValue: 1,
      targetValue: 1,
      status: claimedAt ? "CLAIMED" : "CLAIMABLE",
      claimedAt,
    };
  }

  function session(): Schema["AuctionCard"] {
    return {
      id: auctionId,
      title: "秋季观展名额",
      coverUrl: null,
      status: "ACTIVE",
      biddable: true,
      highestBidAmount: highest,
      startingPrice: 20,
      minBidIncrement: 10,
      bidCount: extended ? 3 : 2,
      effectiveEndsAt: new Date(endsAt).toISOString(),
    };
  }

  return (route, path) => {
    if (path === "/me/incentives/summary") return route.fulfill({ json: summary() });
    if (path === "/me/incentives/badges") return route.fulfill({ json: [badge] });
    if (path === "/me/incentives/tasks") return route.fulfill({ json: [task()] });
    if (path === `/me/incentives/tasks/${taskId}/claim`) {
      expect(route.request().method()).toBe("POST");
      expect(claimedAt).toBeNull();
      claimedAt = new Date().toISOString();
      available += 20;
      return route.fulfill({ json: task() });
    }
    if (path === "/me/incentives/leaderboard")
      return route.fulfill({
        json: {
          statDate: "2026-12-04",
          telegramBound: true,
          myRankPosition: 1,
          updateFrequency: "每小时更新",
          entries: [{ rankPosition: 1, displayName: "林**", messageCount: 18 }],
        } satisfies Schema["LeaderboardView"],
      });
    if (path === "/me/incentives/weekly-ranking")
      return route.fulfill({
        json: Array.from(
          { length: 7 },
          (_, i) =>
            ({
              statDate: new Date(Date.UTC(2026, 10, 28 + i)).toISOString().slice(0, 10),
              rankPosition: i === 1 ? null : 1,
              messageCount: 12 + i,
              rewardPoints: i === 6 || i === 1 ? 0 : 4,
              settlementStatus: i === 6 ? "UNSETTLED" : "SETTLED",
            }) satisfies Schema["DailyRankingView"],
        ),
      });
    if (path === "/me/incentives/ranking-rewards")
      return route.fulfill({ json: [{ throughRank: null, rewardPoints: 4 }] });
    if (path === "/auctions")
      return route.fulfill({ json: { items: [session()], totalElements: 1 } });
    if (path === auctionPath)
      return route.fulfill({
        headers: { Date: new Date().toUTCString() },
        json: {
          session: session(),
          eligibility: {
            canBid: true,
            telegramBound: true,
            availablePoints: available,
            myFrozenPoints: frozen,
            myHighestBid: frozen,
            minNextBidAmount: highest + 10,
            reputationScore: summary().reputationScore,
          },
          rules: {
            antiSnipingWindowSeconds: 60,
            extensionStepSeconds: 30,
            maxTotalExtensionSeconds: 120,
            minBidIncrement: 10,
            startingPrice: 20,
            rewardQualificationName: "秋季观展资格",
          },
          bids: [{ bidder: { displayName: extended ? "林**" : "张**" }, bidAmount: highest }],
          totalExtendedSeconds: extended,
          remainingExtensionSeconds: 120 - extended,
          itemDescription: "秋季展览入场名额一份。",
          rulesText: "截止时出价最高的会员获得名额。",
          noticeText: "中标后请在三日内联系领取。",
        } satisfies Schema["AuctionDetail"],
      });
    if (path === `${auctionPath}/bids` && route.request().method() === "POST") {
      expect(route.request().postDataJSON()).toEqual({ bidAmount: 60 });
      const delta = 60 - frozen;
      highest = 60;
      frozen = highest;
      available -= delta;
      extended += 30;
      endsAt += 30_000;
      return route.fulfill({
        status: 201,
        json: {
          bidAmount: highest,
          incrementalFreezeAmount: delta,
          totalFrozenForSession: frozen,
          triggeredExtensionSeconds: 30,
          effectiveEndsAt: new Date(endsAt).toISOString(),
        } satisfies Schema["BidReceipt"],
      });
    }
  };
}
