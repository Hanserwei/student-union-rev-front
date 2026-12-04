import { QueryClient } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  detailOptions,
  lobbyOptions,
  myAuctionOptions,
} from "../src/features/auctions/api/queries";
import { changeSession, meQueryOptions } from "../src/features/identity";
import { activitiesOptions, activityOptions } from "../src/features/incentives/activities/queries";
import {
  badgesOptions,
  ledgerOptions,
  summaryOptions,
  tasksOptions,
} from "../src/features/incentives/api/assets";
import {
  leaderboardOptions,
  rankingRewardsOptions,
  weeklyRankingOptions,
} from "../src/features/incentives/ranking/queries";

const newMember = { userId: "other-member", favoriteCount: 0 };
const server = setupServer(http.get("*/api/v1/me", () => HttpResponse.json(newMember)));
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterAll(() => server.close());

it.each(["guest", "authenticated"] as const)(
  "切换为 %s 会清空前一会员的激励与竞拍数据",
  async (state) => {
    const client = new QueryClient();
    const owner = "previous-member";
    const scope = { owner, city: "cd" };
    client.setQueryData(meQueryOptions().queryKey, () => ({ userId: owner, favoriteCount: 0 }));
    const projections = [
      summaryOptions(owner),
      badgesOptions(owner),
      tasksOptions(owner),
      ledgerOptions(owner, 1, 20),
      activitiesOptions(owner, 0, 20),
      activityOptions(owner, "activity"),
      leaderboardOptions(owner),
      weeklyRankingOptions(owner),
      rankingRewardsOptions(owner),
      lobbyOptions(scope, { page: 0, size: 20, tab: "ACTIVE" }),
      myAuctionOptions(scope, { page: 0, size: 20, tab: "WON" }),
      detailOptions(scope, "auction"),
    ];
    for (const query of projections) client.setQueryData(query.queryKey, "前一会员的私有投影");

    await changeSession(client, state);

    expect(
      client
        .getQueryCache()
        .getAll()
        .map((query) => query.queryKey),
    ).toEqual([meQueryOptions().queryKey]);
    expect(client.getQueryData(meQueryOptions().queryKey)).toEqual(
      state === "guest" ? null : newMember,
    );
  },
);
