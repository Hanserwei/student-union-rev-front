import type { components } from "@student-union/api-client";
import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { rankingServer } from "./fixtures/ranking";
import { renderRoute } from "./render-route";

const server = rankingServer();

it("打开奖励规则后按服务端档位显示动态区间及其余参榜者积分", async () => {
  server.use(
    http.get("*/api/v1/me/incentives/ranking-rewards", () =>
      HttpResponse.json([
        { throughRank: 1, rewardPoints: 37 },
        { throughRank: 8, rewardPoints: 23 },
        { throughRank: null, rewardPoints: 4 },
      ] satisfies components["schemas"]["RankingRewardTier"][]),
    ),
  );
  await renderRoute("/me/ranking");

  fireEvent.click(await screen.findByRole("button", { name: "奖励规则" }));

  const rules = within(await screen.findByRole("dialog", { name: "日榜奖励规则" }));
  await rules.findByText("其余有发言参榜者");
  expect(rules.getAllByRole("term").map((tier) => tier.textContent)).toEqual([
    "第 1 名",
    "第 2 至 8 名",
    "其余有发言参榜者",
  ]);
  expect(rules.getAllByRole("definition").map((reward) => reward.textContent)).toEqual([
    "+37 积分",
    "+23 积分",
    "+4 积分",
  ]);
});
