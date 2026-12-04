import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import {
  auctionId,
  auctionPath,
  auctionServer,
  detail,
  memberId,
  setField,
} from "./auction-fixtures";
import { renderRoute } from "./render-route";

const server = auctionServer();

it("待上架场次激活时提交当前版本并刷新状态", async () => {
  let active = false,
    write: unknown;
  server.use(
    http.get(`*/api/v1/admin/auctions/${auctionId}`, () =>
      HttpResponse.json({
        ...detail,
        status: active ? "ACTIVE" : "SCHEDULED",
        version: active ? 9 : 8,
      }),
    ),
    http.post("*/api/v1/admin/auctions/:id/activate", async ({ request }) => {
      write = await request.json();
      active = true;
      return HttpResponse.json({ auctionId, status: "ACTIVE", version: 9 });
    }),
  );
  await renderRoute(auctionPath);
  fireEvent.click(await screen.findByRole("button", { name: "上架场次" }));

  await screen.findByText("已上架 · 版本 9");
  expect(write).toEqual({ expectedVersion: 8 });
});
it("确认取消后显示服务端退回持仓数与积分总额", async () => {
  let cancelled = false,
    write: unknown;
  server.use(
    http.get(`*/api/v1/admin/auctions/${auctionId}`, () =>
      HttpResponse.json({
        ...detail,
        status: cancelled ? "CANCELLED" : "ACTIVE",
        bidCount: 2,
        version: cancelled ? 9 : 8,
      }),
    ),
    http.post("*/api/v1/admin/auctions/:id/cancel", async ({ request }) => {
      write = await request.json();
      cancelled = true;
      return HttpResponse.json({
        auctionId,
        status: "CANCELLED",
        version: 9,
        refundedCount: 2,
        refundedPointsTotal: 700,
      });
    }),
  );
  await renderRoute(auctionPath);
  fireEvent.click(await screen.findByRole("button", { name: "取消场次" }));
  const confirm = await screen.findByRole("button", { name: "确认取消场次" });
  expect(confirm).toHaveProperty("disabled", true);
  setField("操作理由", "  重复安排  ");
  fireEvent.click(confirm);

  await screen.findByText("已取消场次，退还 2 笔持仓，共 700 积分。");
  expect(write).toEqual({ expectedVersion: 8, reason: "重复安排" });
});
it("到期手结遭遇其他操作先行交割时，刷新后显示已发放资格和中标会员", async () => {
  let settled = false,
    write: unknown;
  server.use(
    http.get(`*/api/v1/admin/auctions/${auctionId}`, () =>
      HttpResponse.json({
        ...detail,
        status: settled ? "SETTLED" : "ACTIVE",
        version: settled ? 9 : 8,
        effectiveEndsAt: "2001-01-02T00:00:00Z",
        winnerUserId: settled ? memberId : null,
        qualification: settled ? { qualificationCode: "SAPPER", qualificationName: "工兵" } : null,
      }),
    ),
    http.post("*/api/v1/admin/auctions/:id/settle", async ({ request }) => {
      write = await request.json();
      settled = true;
      return HttpResponse.json(
        { code: "CONFLICT", detail: "此场次已交割" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );
  await renderRoute(auctionPath);
  fireEvent.click(await screen.findByRole("button", { name: "手动交割" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "确认交割" }));
  await within(dialog).findByText("此场次已交割");
  expect(write).toEqual({ expectedVersion: 8 });
  fireEvent.click(within(dialog).getByRole("button", { name: "刷新状态" }));

  await waitFor(() =>
    expect(screen.getByRole("link", { name: memberId }).getAttribute("href")).toBe(
      `/admin/users/${memberId}`,
    ),
  );
  expect(screen.getByText(/已发放资格 · 工兵 SAPPER/)).toBeDefined();
});

it("服务端实际截止尚未到达时，即使设备时间超前也不能手动交割", async () => {
  server.use(
    http.get(`*/api/v1/admin/auctions/${auctionId}`, () =>
      HttpResponse.json(
        {
          ...detail,
          status: "ACTIVE",
          startsAt: "2000-01-01T00:00:00Z",
          effectiveEndsAt: "2000-01-02T00:00:00Z",
        },
        { headers: { Date: "Sat, 01 Jan 2000 23:00:00 GMT" } },
      ),
    ),
  );
  await renderRoute(auctionPath);

  expect(await screen.findByRole("button", { name: "手动交割" })).toHaveProperty("disabled", true);
  expect(screen.queryByRole("button", { name: "修订场次" })).toBeNull();
});
