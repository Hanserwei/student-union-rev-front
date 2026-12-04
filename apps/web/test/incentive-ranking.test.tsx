import type { components } from "@student-union/api-client";
import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { board, rankingServer } from "./fixtures/ranking";
import { renderRoute } from "./render-route";

const server = rankingServer();

it("会员未绑定 Telegram 时可从当日榜单直接前往账号安全", async () => {
  await renderRoute("/me/ranking");

  const list = within(await screen.findByRole("region", { name: "最近发言榜单" }));
  expect(list.getByRole("link", { name: "去绑定 Telegram" }).getAttribute("href")).toBe(
    "/me/security",
  );
  expect(list.getByText("每十分钟更新")).toBeDefined();
  expect(list.getByText("UTC 自然日", { exact: false })).toBeDefined();
  expect(list.getByText("2026-12-04")).toBeDefined();
  expect(list.getByText("暂无名次")).toBeDefined();
});

it("已绑定会员看到本人名次以及公开榜单的脱敏昵称和发言数", async () => {
  server.use(
    http.get("*/api/v1/me/incentives/leaderboard", () =>
      HttpResponse.json({
        ...board,
        telegramBound: true,
        myRankPosition: 7,
      } satisfies components["schemas"]["LeaderboardView"]),
    ),
  );

  await renderRoute("/me/ranking");

  const list = within(await screen.findByRole("region", { name: "最近发言榜单" }));
  expect(list.getByText("第 7 名")).toBeDefined();
  expect(list.getByText("Telegram 已绑定")).toBeDefined();
  const top = within(list.getByRole("list", { name: "发言前十名" }));
  expect(top.getByText("青＊＊")).toBeDefined();
  expect(top.getByText("91")).toBeDefined();
});
