import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { bidsApi, detail, detailApi, openBid, session } from "./fixtures/auction";
import { identityServer } from "./fixtures/identity-server";
import { memberAssets } from "./fixtures/incentive-assets";
import { renderRoute } from "./render-route";

const server = identityServer();
it("出价成功后立即刷新曾查看的资产、持仓、本场详情与收起的出价历史", async () => {
  const reads = { summary: 0, mine: 0, history: 0, detail: 0 };
  server.use(
    http.get("*/api/v1/me/incentives/summary", () => {
      reads.summary++;
      return HttpResponse.json(memberAssets);
    }),
    http.get("*/api/v1/me/auctions", () => {
      reads.mine++;
      return HttpResponse.json({
        items: [{ session, myHighestBid: 80, myFrozenPoints: 80 }],
      } satisfies components["schemas"]["PageResultMyAuction"]);
    }),
    http.get(detailApi, () => {
      reads.detail++;
      return HttpResponse.json(detail);
    }),
    http.get(bidsApi, () => {
      reads.history++;
      return HttpResponse.json({
        items: [{ bidder: { displayName: "历***" }, bidAmount: 95 }],
      } satisfies components["schemas"]["BidPage"]);
    }),
    http.post(bidsApi, () =>
      HttpResponse.json(
        {
          bidAmount: 100,
          incrementalFreezeAmount: 20,
          totalFrozenForSession: 100,
          triggeredExtensionSeconds: 0,
        } satisfies components["schemas"]["BidReceipt"],
        { status: 201 },
      ),
    ),
  );
  await renderRoute("/me");
  await screen.findByText("120");
  fireEvent.click(screen.getByRole("link", { name: "我的参拍" }));
  fireEvent.click(await screen.findByRole("link", { name: /夏日会员资格/ }));
  fireEvent.click(await screen.findByRole("button", { name: "查看全部出价记录" }));
  await screen.findByText("历***");
  fireEvent.click(screen.getByRole("button", { name: "收起全部记录" }));
  const form = within(await openBid());
  const previous = { ...reads };

  fireEvent.click(form.getByRole("button", { name: "确认出价" }));

  await waitFor(() =>
    expect(reads).toEqual({
      summary: previous.summary + 1,
      mine: previous.mine + 1,
      detail: previous.detail + 1,
      history: previous.history + 1,
    }),
  );
});
