import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { detail, detailPath, eligibility, serveDetails, session } from "./fixtures/auction";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

it("最高出价来自其他人时，在个人持仓与时间轴分别标出被超越和领先", async () => {
  serveDetails(server, () => ({
    ...detail,
    bids: [
      ...detail.bids,
      { bidAmount: eligibility.myHighestBid, bidder: { displayName: "河***" } },
    ],
  }));

  await renderRoute(detailPath);

  const assets = within(await screen.findByRole("region", { name: "我的出价资格" }));
  expect(assets.getByText("已被超越")).toBeDefined();
  const timeline = within(screen.getByRole("list", { name: "出价时间轴" }));
  const rows = timeline.getAllByRole("listitem");
  expect(rows.find((row) => within(row).queryByText("当前领先"))?.textContent).toContain("95 分");
  expect(rows.find((row) => within(row).queryByText("已被超越"))?.textContent).toContain("80 分");
});

it("个人出价追平场内最高价时提示领先，仍可按资格继续出价", async () => {
  serveDetails(server, () => ({
    ...detail,
    eligibility: {
      ...eligibility,
      myHighestBid: session.highestBidAmount,
      myFrozenPoints: session.highestBidAmount,
    },
  }));

  await renderRoute(detailPath);

  const assets = within(await screen.findByRole("region", { name: "我的出价资格" }));
  expect(assets.getByText("当前领先")).toBeDefined();
  expect(assets.getByRole("button", { name: "我要出价" })).toBeDefined();
});

it("取消场次保留历史金额但不再标示实时领先状态", async () => {
  serveDetails(server, () => ({
    ...detail,
    session: { ...session, status: "CANCELLED", biddable: false },
    eligibility: { ...eligibility, canBid: false, myFrozenPoints: 0 },
  }));

  await renderRoute(detailPath);

  const timeline = within(await screen.findByRole("list", { name: "出价时间轴" }));
  expect(timeline.getByText("95 分")).toBeDefined();
  expect(screen.queryByText("当前领先")).toBeNull();
  expect(screen.queryByText("已被超越")).toBeNull();
});
