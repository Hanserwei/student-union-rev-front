import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { auctionId, auctionPath, auctionServer, detail } from "./auction-fixtures";
import { chooseRowAction, expectRowActionDisabled } from "./choose-option";
import { renderRoute } from "./render-route";

const server = auctionServer();

it("竞拍列表对已上架或有出价场次禁用删除，待上架无出价场次支持受控删除", async () => {
  const activeAuction: components["schemas"]["AdminAuctionSummary"] = {
    auctionId: "2fa11914-6198-4a24-b816-c3ba982e8792",
    title: "进行中竞拍",
    status: "ACTIVE",
    bidCount: 2,
    startsAt: "2026-01-01T00:00:00Z",
    scheduledEndsAt: "2099-01-01T12:00:00Z",
    effectiveEndsAt: "2099-01-01T12:00:00Z",
    createdAt: "2026-01-01T00:00:00Z",
    version: 3,
  };
  const cancelledNoBid: components["schemas"]["AdminAuctionSummary"] = {
    auctionId,
    title: "已取消零出价场次",
    status: "CANCELLED",
    bidCount: 0,
    startsAt: "2026-01-01T00:00:00Z",
    scheduledEndsAt: "2099-01-01T12:00:00Z",
    effectiveEndsAt: "2099-01-01T12:00:00Z",
    createdAt: "2026-01-01T00:00:00Z",
    version: 4,
  };
  let items: components["schemas"]["AdminAuctionSummary"][] = [activeAuction, cancelledNoBid];
  let deletedBody: unknown;
  server.use(
    http.get("*/api/v1/admin/auctions/stats", () =>
      HttpResponse.json({
        scheduledCount: 0,
        activeCount: 1,
        settledCount: 0,
        cancelledCount: 1,
        totalHeldPoints: 0,
      }),
    ),
    http.get("*/api/v1/admin/auctions", () =>
      HttpResponse.json({ items, totalElements: items.length }),
    ),
    http.delete(`*/api/v1/admin/auctions/${auctionId}`, async ({ request }) => {
      deletedBody = await request.json();
      items = items.filter((item) => item.auctionId !== auctionId);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await renderRoute("/admin/auctions");
  await expectRowActionDisabled("删除场次", "进行中竞拍");

  await chooseRowAction("删除场次", "已取消零出价场次");
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "清理取消场次" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除场次" }));

  await waitFor(() => expect(deletedBody).toEqual({ expectedVersion: 4, reason: "清理取消场次" }));
  await waitFor(() => expect(screen.queryByText("已取消零出价场次")).toBeNull());
});

it("竞拍详情页删除待上架无出价场次后立即跳回竞拍列表", async () => {
  let deletedBody: unknown;
  server.use(
    http.get("*/api/v1/admin/auctions/stats", () =>
      HttpResponse.json({
        scheduledCount: 0,
        activeCount: 0,
        settledCount: 0,
        cancelledCount: 0,
        totalHeldPoints: 0,
      }),
    ),
    http.get("*/api/v1/admin/auctions", () => HttpResponse.json({ items: [], totalElements: 0 })),
    http.delete(`*/api/v1/admin/auctions/${auctionId}`, async ({ request }) => {
      deletedBody = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );

  const router = await renderRoute(auctionPath);
  fireEvent.click(await screen.findByRole("button", { name: "删除场次" }));
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "误建测试场次" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除场次" }));

  await waitFor(() =>
    expect(deletedBody).toEqual({ expectedVersion: detail.version, reason: "误建测试场次" }),
  );
  await waitFor(() => expect(router.state.location.pathname).toBe("/admin/auctions"));
});
