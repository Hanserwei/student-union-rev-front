import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { auctionId, auctionServer } from "./auction-fixtures";
import { renderRoute } from "./render-route";

const server = auctionServer();

const secondAuctionId = "99887766-5544-4321-8765-abcdef123456";

const rows: components["schemas"]["AdminAuctionSummary"][] = [
  {
    auctionId,
    title: "夏季资格竞拍",
    status: "SCHEDULED",
    bidCount: 0,
    version: 8,
    effectiveEndsAt: "2099-01-01T12:00:00Z",
  },
  {
    auctionId: secondAuctionId,
    title: "到期待结专场",
    status: "ACTIVE",
    bidCount: 2,
    version: 4,
    effectiveEndsAt: "2000-01-02T00:00:00Z",
  },
];

it("竞拍列表支持批量激活、批量交割、批量取消（含高危冻结退回提示）与批量删除并刷新统计卡片", async () => {
  const statsReads = vi.fn();
  const listReads = vi.fn();
  let activateBody: unknown;
  let settleBody: unknown;
  let cancelBody: unknown;
  let deleteBody: unknown;

  server.use(
    http.get("*/api/v1/admin/auctions/stats", () => {
      statsReads();
      return HttpResponse.json({
        scheduledCount: 1,
        settledCount: 0,
        cancelledCount: 0,
        activeOpenCount: 0,
        duePendingSettlementCount: 1,
        totalHeldPoints: 800,
      });
    }),
    http.get("*/api/v1/admin/auctions", () => {
      listReads();
      return HttpResponse.json({ items: rows, totalElements: rows.length });
    }),
    http.post("*/api/v1/admin/auctions/batch-activate", async ({ request }) => {
      activateBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: auctionId, status: "SUCCEEDED", version: 9 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/auctions/batch-settle", async ({ request }) => {
      settleBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: secondAuctionId, status: "SUCCEEDED", version: 5 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/auctions/batch-cancel", async ({ request }) => {
      cancelBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: secondAuctionId, status: "SUCCEEDED", version: 5 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/auctions/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: auctionId, status: "SUCCEEDED", version: 9 },
          {
            id: secondAuctionId,
            status: "FAILED",
            errorCode: "BUSINESS_ERROR",
            detail: "已有出价记录，不可删除",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/auctions");
  await screen.findByText("到期待结专场");

  // 1. 批量上架激活
  fireEvent.click(screen.getAllByRole("checkbox")[1] as HTMLElement);
  expect(screen.getByText("单次最多 50 场")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "批量上架激活" }));
  const activateDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(activateDialog.getByRole("button", { name: "确认批量上架激活" }));

  await waitFor(() =>
    expect(activateBody).toEqual({
      items: [{ id: auctionId, expectedVersion: 8 }],
    }),
  );

  // 2. 批量手动交割
  fireEvent.click(screen.getAllByRole("checkbox")[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量手动交割" }));
  const settleDialog = within(await screen.findByRole("dialog"));
  expect(settleDialog.getByText(/仅已到实际截止时间的开放场次会被交割/)).toBeDefined();
  fireEvent.click(settleDialog.getByRole("button", { name: "确认批量手动交割" }));

  await waitFor(() =>
    expect(settleBody).toEqual({
      items: [{ id: secondAuctionId, expectedVersion: 4 }],
    }),
  );

  // 3. 批量取消场次（校验 ReasonDialog 必填与高危冻结退回提示）
  fireEvent.click(screen.getAllByRole("checkbox")[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量取消场次" }));
  const cancelDialog = within(await screen.findByRole("dialog"));
  expect(cancelDialog.getByText(/取消将全额退回所有参与者的冻结积分/)).toBeDefined();
  expect(cancelDialog.getByRole("button", { name: "确认批量取消场次" })).toHaveProperty(
    "disabled",
    true,
  );
  fireEvent.change(cancelDialog.getByLabelText("操作理由"), {
    target: { value: "规则变更临时取消" },
  });
  fireEvent.click(cancelDialog.getByRole("button", { name: "确认批量取消场次" }));

  await waitFor(() =>
    expect(cancelBody).toEqual({
      reason: "规则变更临时取消",
      items: [{ id: secondAuctionId, expectedVersion: 4 }],
    }),
  );

  // 4. 批量删除场次（验证部分失败回执与列表+KPI 统计刷新）
  const statsBefore = statsReads.mock.calls.length;
  const listBefore = listReads.mock.calls.length;

  const boxes = screen.getAllByRole("checkbox");
  fireEvent.click(boxes[1] as HTMLElement);
  fireEvent.click(boxes[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量删除场次" }));
  const deleteDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(deleteDialog.getByLabelText("操作理由"), {
    target: { value: "清理无效草稿" },
  });
  fireEvent.click(deleteDialog.getByRole("button", { name: "确认批量删除场次" }));

  await waitFor(() =>
    expect(deleteBody).toEqual({
      reason: "清理无效草稿",
      items: [
        { id: auctionId, expectedVersion: 8 },
        { id: secondAuctionId, expectedVersion: 4 },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量删除场次结果")).toBeDefined();
  expect(resultDialog.getByText("已有出价记录，不可删除")).toBeDefined();

  await waitFor(() => {
    expect(statsReads.mock.calls.length).toBeGreaterThan(statsBefore);
    expect(listReads.mock.calls.length).toBeGreaterThan(listBefore);
  });
});
