import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { auctionId, auctionPath, auctionServer, memberId, setField } from "./auction-fixtures";
import { renderRoute } from "./render-route";

const server = auctionServer();
it("竞价流水与持仓担保状态分页时按当前页签读取并更新地址", async () => {
  const pages: string[] = [];
  server.use(
    http.get("*/api/v1/admin/auctions/:id/bids", ({ request }) => {
      const p = new URL(request.url).searchParams.get("page");
      pages.push(`bids-${p}`);
      return HttpResponse.json({
        totalElements: 21,
        items: [
          {
            bidId: auctionId,
            userId: memberId,
            displayName: `出价会员 ${p}`,
            incrementalFreezeAmount: 100,
            bidAmount: 300,
            triggeredExtensionSeconds: 0,
          },
        ],
      });
    }),
    http.get("*/api/v1/admin/auctions/:id/holds", ({ request }) => {
      const p = new URL(request.url).searchParams.get("page");
      pages.push(`holds-${p}`);
      return HttpResponse.json({
        totalElements: 21,
        items: [
          {
            userId: memberId,
            frozenPoints: 300,
            highestBidAmount: 300,
            settlementState: p === "0" ? "HELD" : "REFUNDED",
          },
        ],
      });
    }),
  );
  const router = await renderRoute(auctionPath);
  await screen.findByRole("link", { name: "出价会员 0" });
  fireEvent.click(screen.getByRole("button", { name: "下一页" }));
  await screen.findByRole("link", { name: "出价会员 1" });
  fireEvent.click(screen.getByRole("tab", { name: "持仓担保状态" }));
  await screen.findByText("冻结中（HELD）");
  fireEvent.click(screen.getByRole("button", { name: "下一页" }));

  await screen.findByText("已退回（REFUNDED）");
  expect(router.state.location.search).toMatchObject({ tab: "holds", page: 1 });
  expect(pages).toEqual(["bids-0", "bids-1", "holds-0", "holds-1"]);
});
it("台账筛选按资格、场次及会员读取并提供关联详情链接", async () => {
  const filters: Record<string, string>[] = [];
  server.use(
    http.get("*/api/v1/admin/auctions/qualifications", ({ request }) => {
      filters.push(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json({
        items: [
          { auctionId, userId: memberId, qualificationCode: "SAPPER", qualificationName: "工兵" },
        ],
        totalElements: 1,
      });
    }),
  );
  const router = await renderRoute("/admin/auctions/qualifications?page=2&size=10");
  await screen.findByText("工兵");
  setField("会员 UUID", memberId);
  setField("场次 UUID", auctionId);
  setField("资格编码", "SAPPER");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));

  await waitFor(() =>
    expect(filters.at(-1)).toEqual({
      page: "0",
      size: "10",
      userId: memberId,
      auctionId,
      qualificationCode: "SAPPER",
    }),
  );
  expect(router.state.location.search).toMatchObject({
    userId: memberId,
    auctionId,
    qualificationCode: "SAPPER",
    page: 0,
  });
  expect(screen.getByRole("link", { name: auctionId }).getAttribute("href")).toBe(auctionPath);
  expect(screen.getByRole("link", { name: memberId }).getAttribute("href")).toBe(
    `/admin/users/${memberId}`,
  );
});
it("中标资格台账优先展示会员昵称/用户名与场次标题，并支持关键词 q 检索", async () => {
  const requests: URL[] = [];
  server.use(
    http.get("*/api/v1/admin/auctions/qualifications", ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json({
        items: [
          {
            id: "qual-1",
            auctionId,
            auctionTitle: "夏季资格竞拍",
            userId: memberId,
            displayName: "南门会员",
            username: "south_member",
            qualificationCode: "SAPPER",
            qualificationName: "工兵",
            grantedAt: "2026-06-10T10:00:00Z",
          },
        ],
        totalElements: 1,
      });
    }),
  );
  const router = await renderRoute("/admin/auctions/qualifications?page=1");
  expect(
    (await screen.findByRole("link", { name: "南门会员 @south_member" })).getAttribute("href"),
  ).toBe(`/admin/users/${memberId}`);
  expect((await screen.findByRole("link", { name: "夏季资格竞拍" })).getAttribute("href")).toBe(
    auctionPath,
  );

  setField("关键词", "夏季");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));
  await waitFor(() => expect(requests.at(-1)?.searchParams.get("q")).toBe("夏季"));
  expect(router.state.location.search).toMatchObject({ q: "夏季", page: 0 });
});
