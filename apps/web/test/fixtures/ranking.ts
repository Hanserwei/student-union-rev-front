import type { components } from "@student-union/api-client";
import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { identityServer } from "./identity-server";

export const board = {
  statDate: "2026-12-04",
  telegramBound: false,
  myRankPosition: null,
  updateFrequency: "每十分钟更新",
  entries: [
    {
      rankPosition: 1,
      displayName: "青＊＊",
      avatarUrl: "https://example.com/avatar.jpg",
      messageCount: 91,
    },
  ],
} satisfies components["schemas"]["LeaderboardView"];

const week: components["schemas"]["DailyRankingView"][] = [
  {
    statDate: "2026-11-28",
    messageCount: 2,
    rankPosition: 8,
    rewardPoints: 8,
    settlementStatus: "SETTLED",
  },
  {
    statDate: "2026-11-29",
    messageCount: 0,
    rankPosition: null,
    rewardPoints: 0,
    settlementStatus: "SETTLED",
  },
  {
    statDate: "2026-11-30",
    messageCount: 4,
    rankPosition: 3,
    rewardPoints: 20,
    settlementStatus: "SETTLED",
  },
  {
    statDate: "2026-12-01",
    messageCount: 9,
    rankPosition: 2,
    rewardPoints: 25,
    settlementStatus: "SETTLED",
  },
  {
    statDate: "2026-12-02",
    messageCount: 0,
    rankPosition: null,
    rewardPoints: 0,
    settlementStatus: "SETTLED",
  },
  {
    statDate: "2026-12-03",
    messageCount: 16,
    rankPosition: null,
    rewardPoints: 0,
    settlementStatus: "UNSETTLED",
  },
  {
    statDate: "2026-12-04",
    messageCount: 5,
    rankPosition: 4,
    rewardPoints: 0,
    settlementStatus: "UNSETTLED",
  },
];

export function rankingServer(): ReturnType<typeof identityServer> {
  const server = identityServer();
  beforeEach(() =>
    server.use(
      http.get("*/api/v1/me/incentives/leaderboard", () => HttpResponse.json(board)),
      http.get("*/api/v1/me/incentives/weekly-ranking", () => HttpResponse.json(week)),
    ),
  );
  return server;
}
