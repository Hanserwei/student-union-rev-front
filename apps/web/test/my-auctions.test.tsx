import type { components } from "@student-union/api-client";
import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { auctionId, session } from "./fixtures/auction";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();
it("我的参拍列表区分冻结、中标、退款并展示中标资格", async () => {
  const states = ["HELD", "SETTLED_WINNER", "REFUNDED"];
  server.use(
    http.get("*/api/v1/me/auctions", () =>
      HttpResponse.json({
        items: states.map((settlementState, i) => ({
          session: { ...session, id: i === 0 ? auctionId : `场次${i}` },
          myFrozenPoints: i === 0 ? 60 : 0,
          myHighestBid: 60,
          settlementState,
          qualification:
            i === 1
              ? { qualificationName: "夏日体验资格", grantedAt: "2099-07-06T12:30:00Z" }
              : null,
        })),
        totalElements: 3,
      } satisfies components["schemas"]["PageResultMyAuction"]),
    ),
  );

  await renderRoute("/me/auctions");

  const entries = await screen.findAllByRole("link", { name: /夏日会员资格/ });
  expect(entries).toHaveLength(3);
  const [held, won, refunded] = entries;
  if (!held || !won || !refunded) throw new Error("缺少参拍记录");
  expect(within(held).getByText("竞价冻结中")).toBeDefined();
  expect(held.getAttribute("href")).toBe(`/auctions/${auctionId}`);
  expect(within(won).getByText("已中标")).toBeDefined();
  expect(within(won).getByText(/夏日体验资格.*授予/)).toBeDefined();
  expect(within(refunded).getByText("已退款")).toBeDefined();
});
