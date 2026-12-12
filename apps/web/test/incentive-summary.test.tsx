import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { identityServer } from "./fixtures/identity-server";
import { memberAssets } from "./fixtures/incentive-assets";
import { renderRoute } from "./render-route";

const server = identityServer();
it("会员资产卡应展示服务端四项资产和下一枚徽章的实际进度", async () => {
  server.use(http.get("*/api/v1/me/incentives/summary", () => HttpResponse.json(memberAssets)));

  await renderRoute("/me");

  const card = within(await screen.findByRole("region", { name: "积分与信誉资产" }));
  for (const value of ["120", "30", "150", "12", "初识", "下一枚徽章 · 贡献者", "还需 11 点信誉"]) {
    expect(card.getByText(value)).toBeDefined();
  }
  const bar = card.getByRole("progressbar", { name: "下一枚徽章解锁进度" });
  expect(bar.getAttribute("value")).toBe("12");
  expect(bar.getAttribute("max")).toBe("23");
});

it("下一枚徽章为空时应告知会员已解锁最高等级徽章", async () => {
  server.use(
    http.get("*/api/v1/me/incentives/summary", () =>
      HttpResponse.json({ ...memberAssets, nextBadge: null }),
    ),
  );

  await renderRoute("/me");

  expect(await screen.findByText("已解锁最高等级徽章")).toBeDefined();
  expect(screen.queryByRole("progressbar")).toBeNull();
});

it("身份卡与收藏入口同步展示当前会员的收藏数", async () => {
  await renderRoute("/me");

  const card = within(await screen.findByRole("region", { name: "积分与信誉资产" }));
  expect(card.getByText("2")).toBeDefined();
  expect(screen.getByRole("link", { name: "我的收藏，共 2 份档案" })).toBeDefined();
});

it("游客可从欢迎卡登录或注册，页面不显示会员资产", async () => {
  server.use(http.get("*/api/v1/me", () => new HttpResponse(null, { status: 401 })));

  await renderRoute("/me");

  expect((await screen.findByRole("link", { name: "登录" })).getAttribute("href")).toBe("/login");
  expect(screen.getByRole("link", { name: "注册" }).getAttribute("href")).toBe("/register");
  expect(screen.queryByRole("region", { name: "积分与信誉资产" })).toBeNull();
});
