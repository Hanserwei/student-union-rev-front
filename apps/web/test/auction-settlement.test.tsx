import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { detail, detailPath, eligibility, serveDetails, session } from "./fixtures/auction";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();
it("场次结算后显示中标会员的公示名、授予资格和领取说明", async () => {
  serveDetails(server, () => ({
    ...detail,
    session: { ...session, status: "SETTLED", biddable: false },
    eligibility: { ...eligibility, canBid: false, ineligibleReason: "场次已结算" },
    winner: {
      bidder: { displayName: "山***" },
      qualification: { qualificationName: "春日资格", grantedAt: "2099-07-06T12:30:00Z" },
    },
  }));

  await renderRoute(detailPath);

  expect(await screen.findByText("山***")).toBeDefined();
  expect(screen.getByText("获授资格 · 春日资格")).toBeDefined();
  expect(screen.getByText("中标后联系工作人员。")).toBeDefined();
  expect(screen.getByText("请在领取期内联系。")).toBeDefined();
  expect(
    within(screen.getByRole("region", { name: "我的出价资格" })).queryByRole("button", {
      name: "我要出价",
    }),
  ).toBeNull();
});

it("取消场次明确说明已冻结积分的返还结果", async () => {
  serveDetails(server, () => ({
    ...detail,
    session: { ...session, status: "CANCELLED", biddable: false },
    eligibility: { ...eligibility, canBid: false, ineligibleReason: "已取消" },
  }));

  await renderRoute(detailPath);

  expect(await screen.findByText("本场冻结积分已全额返还。")).toBeDefined();
});
