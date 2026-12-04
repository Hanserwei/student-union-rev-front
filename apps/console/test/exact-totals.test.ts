import { QueryClient } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { cancelAuction } from "../src/features/auctions/api/mutations";
import { auctionDetailOptions, auctionStatsOptions } from "../src/features/auctions/api/queries";
import { incentiveStatsOptions } from "../src/features/dashboard/api/stats";
import { operationsServer } from "./operations-server";

const server = operationsServer();
const value = "9223372036854775806";
function withTotal(body: string): Response {
  return new HttpResponse(body, { headers: { "Content-Type": "application/json" } });
}
it("竞拍总冻结积分超出安全整数时保留每一位，其他计数仍为数字", async () => {
  server.use(
    http.get("*/api/v1/admin/auctions/stats", () =>
      withTotal(
        `{"totalHeldPoints":${value},"activeOpenCount":0,"cancelledCount":0,"duePendingSettlementCount":2,"scheduledCount":0,"settledCount":0}`,
      ),
    ),
  );

  const data = await new QueryClient().fetchQuery(auctionStatsOptions);

  expect(data.totalHeldPoints).toBe(value);
  expect(data.duePendingSettlementCount).toBe(2);
});
it("激励两类积分汇总分别按服务端原始数值读取", async () => {
  server.use(
    http.get("*/api/v1/admin/incentives/stats", () =>
      withTotal(
        `{"totalAvailablePoints":${value},"totalFrozenPoints":${value}1,"totalAccounts":2,"activeActivities":0,"enabledTasks":0,"unsettledSpeechDays":0}`,
      ),
    ),
  );

  const data = await new QueryClient().fetchQuery(incentiveStatsOptions);

  expect(data).toMatchObject({ totalAvailablePoints: value, totalFrozenPoints: `${value}1` });
});
it("核对场次持仓合计时保留超大整数", async () => {
  server.use(
    http.get("*/api/v1/admin/auctions/:id", () =>
      withTotal(
        `{"heldPointsTotal":${value},"bidCount":1,"heldCount":1,"refundedCount":0,"totalExtendedSeconds":0,"version":1}`,
      ),
    ),
  );

  const detail = await new QueryClient().fetchQuery(
    auctionDetailOptions("cfa11914-6198-4a24-b816-c3ba982e8791"),
  );

  expect(detail.heldPointsTotal).toBe(value);
});
it("取消场次回执读取长整型退款金额时不会舍入", async () => {
  server.use(
    http.post("*/api/v1/admin/auctions/:id/cancel", () =>
      withTotal(`{"refundedPointsTotal":${value},"refundedCount":2,"version":2}`),
    ),
  );

  const receipt = await cancelAuction("cfa11914-6198-4a24-b816-c3ba982e8791", 1, "撤销重复场次");

  expect(receipt.refundedPointsTotal).toBe(value);
});
