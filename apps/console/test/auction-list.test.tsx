import { screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { auctionId, auctionServer } from "./auction-fixtures";
import { selectedOptionText } from "./choose-option";
import { renderRoute } from "./render-route";

const server = auctionServer();
it("从分享地址恢复创建时间半开区间和状态时标明到期待交割场次", async () => {
  let filters: unknown;
  server.use(
    http.get("*/api/v1/admin/auctions/stats", () =>
      HttpResponse.json({
        scheduledCount: 0,
        settledCount: 0,
        cancelledCount: 0,
        activeOpenCount: 0,
        duePendingSettlementCount: 1,
        totalHeldPoints: 800,
      }),
    ),
    http.get("*/api/v1/admin/auctions", ({ request }) => {
      filters = Object.fromEntries(new URL(request.url).searchParams);
      return HttpResponse.json({
        totalElements: 1,
        items: [
          {
            auctionId,
            title: "待结资格",
            status: "ACTIVE",
            bidCount: 1,
            version: 1,
            effectiveEndsAt: "2000-01-02T00:00:00Z",
          },
        ],
      });
    }),
  );
  const params = new URLSearchParams({
    status: "ACTIVE",
    from: "2000-01-01T00:00:00Z",
    to: "2000-02-01T00:00:00Z",
    page: "0",
    size: "20",
  });
  await renderRoute(`/admin/auctions?${params}`);

  expect(await screen.findByRole("row", { name: /待结资格 到期待交割/ })).toBeDefined();
  expect(selectedOptionText("场次状态")).toBe("已上架");
  expect(filters).toEqual(Object.fromEntries(params));
});
