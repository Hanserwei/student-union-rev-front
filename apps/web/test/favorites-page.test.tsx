import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { setCityCode } from "../src/lib/city";
import { detailPath, detailServer, listing } from "./fixtures/public-listing";
import { renderRoute } from "./render-route";

const server = detailServer();
const member = http.get("*/api/v1/me", () =>
  HttpResponse.json({
    userId: "member",
    favoriteCount: 2,
  } satisfies components["schemas"]["MyAccount"]),
);
const card = {
  listingId: "id-cq",
  cityCode: "cq",
  displayCode: "CQ-113",
  stageName: "青山",
  tags: [{ name: "园区" }],
  verifiedBadge: false,
} satisfies components["schemas"]["PublishedListingCardSummary"];

it("收藏翻页按地址的页码与大小获取下一页档案", async () => {
  const received: string[][] = [];
  server.use(
    member,
    http.get("*/api/v1/me/favorites", ({ request }) => {
      const search = new URL(request.url).searchParams;
      received.push([search.get("page") ?? "", search.get("size") ?? ""]);
      return HttpResponse.json({
        items: [{ ...card, stageName: search.get("page") === "0" ? "第一页" : "第二页" }],
        totalElements: 2,
      });
    }),
  );

  const router = await renderRoute("/me/favorites?size=1");
  fireEvent.click(await screen.findByRole("button", { name: "下一页" }));

  expect(await screen.findByText("第二页")).toBeDefined();
  expect(router.state.location.search.page).toBe(1);
  expect(received).toEqual([
    ["0", "1"],
    ["1", "1"],
  ]);
  expect(screen.getByText("园区")).toBeDefined();
});

it("从收藏打开其他城市的档案时按档案所属城市发起详情请求", async () => {
  setCityCode("cd");
  const cities: (string | null)[] = [];
  server.use(
    member,
    http.get("*/api/v1/me/favorites", () => HttpResponse.json({ items: [card], totalElements: 1 })),
    http.get(detailPath, ({ request }) => {
      cities.push(request.headers.get("X-City-Code"));
      return HttpResponse.json({
        ...listing,
        displayCode: card.displayCode,
        stageName: card.stageName,
        realShotCount: 0,
      });
    }),
  );

  await renderRoute("/me/favorites");
  fireEvent.click(await screen.findByRole("link", { name: /青山/ }));

  expect(await screen.findByRole("heading", { name: "青山" })).toBeDefined();
  expect(cities).toEqual(["cq"]);
});

it("在其他城市取消收藏时使用所属城市的请求头并刷新列表和账号计数", async () => {
  setCityCode("cd");
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom 没有 Cookie Store，模拟服务端下发的可读 CSRF Cookie。
  document.cookie = "XSRF-TOKEN=testing; Path=/";
  let removed = false;
  let countReads = 0;
  let city: string | null = null;
  server.use(
    http.get("*/api/v1/me", () => {
      countReads++;
      return HttpResponse.json({ userId: "member", favoriteCount: removed ? 0 : 1 });
    }),
    http.get("*/api/v1/me/favorites", () =>
      HttpResponse.json({ items: removed ? [] : [card], totalElements: removed ? 0 : 1 }),
    ),
    http.delete("*/api/v1/me/favorites/CQ-113", ({ request }) => {
      city = request.headers.get("X-City-Code");
      removed = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute("/me/favorites");
  const readsBefore = countReads;
  fireEvent.click(await screen.findByRole("button", { name: "取消收藏 CQ-113" }));

  expect(await screen.findByText("还没有收藏档案")).toBeDefined();
  expect(city).toBe("cq");
  await waitFor(() => expect(countReads).toBeGreaterThan(readsBefore));
});

it("会话响应省略 userId 时按会员身份加载收藏", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({ favoriteCount: 1 } satisfies components["schemas"]["MyAccount"]),
    ),
    http.get("*/api/v1/me/favorites", () => HttpResponse.json({ items: [card], totalElements: 1 })),
  );

  await renderRoute("/me/favorites");

  expect(await screen.findByRole("button", { name: "取消收藏 CQ-113" })).toBeDefined();
});
