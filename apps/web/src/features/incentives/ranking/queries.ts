import type { components } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";
import { memberQuery } from "../../../lib/member-api";

export function leaderboardOptions(
  owner: string | undefined,
): UseQueryOptions<components["schemas"]["LeaderboardView"]> {
  return memberQuery(owner, ["incentives", "leaderboard"], (client, signal) =>
    client.GET("/api/v1/me/incentives/leaderboard", { signal, cache: "no-store" }),
  );
}

export function weeklyRankingOptions(
  owner: string | undefined,
): UseQueryOptions<components["schemas"]["DailyRankingView"][]> {
  return memberQuery(owner, ["incentives", "weekly-ranking"], (client, signal) =>
    client.GET("/api/v1/me/incentives/weekly-ranking", { signal, cache: "no-store" }),
  );
}

export function rankingRewardsOptions(
  owner: string | undefined,
): UseQueryOptions<components["schemas"]["RankingRewardTier"][]> {
  return memberQuery(owner, ["incentives", "ranking-rewards"], (client, signal) =>
    client.GET("/api/v1/me/incentives/ranking-rewards", { signal, cache: "no-store" }),
  );
}
