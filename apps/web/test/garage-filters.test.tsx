import type { components } from "@student-union/api-client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { renderRoute } from "./render-route";

const districtId = "40000000-0000-4000-8000-000000000001";
const tagId = "50000000-0000-4000-8000-000000000002";
const tagId2 = "50000000-0000-4000-8000-000000000003";
const districts = [{ id: districtId, name: "青羊区" }];
const requests: URL[] = [];
const filters = {
  districts,
  groups: [
    {
      name: "风格",
      multiSelect: true,
      tags: [
        { id: tagId, name: "自然", quickFilter: false },
        { id: tagId2, name: "优雅", quickFilter: false },
      ],
    },
  ],
  quickTags: [{ code: "NEW", name: "近期发布", quickFilter: true }],
} satisfies components["schemas"]["ListingFiltersResponse"];
const server = setupServer(
  http.get("*/api/v1/me", () => new HttpResponse(null, { status: 401 })),
  http.get("*/api/v1/public/regions", () => HttpResponse.json({ cities: [] })),
  http.get("*/api/v1/public/collections", () => HttpResponse.json([])),
  http.get("*/api/v1/public/notices/active", () => HttpResponse.json([])),
  http.get("*/api/v1/public/regions/current/districts", () => HttpResponse.json(districts)),
  http.get("*/api/v1/public/listings/filters", () => HttpResponse.json(filters)),
  http.get("*/api/v1/public/listings", ({ request }) => {
    const url = new URL(request.url);
    requests.push(url);
    return HttpResponse.json({
      items: [{ displayCode: "CD-101", stageName: "小青", verifiedBadge: true }],
      totalElements: 42,
    } satisfies components["schemas"]["PageResultListingCardResponse"]);
  }),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  requests.length = 0;
  server.resetHandlers();
});
afterAll(() => server.close());

it("打开分享链接时应还原行政区、快捷标签、排序与分页", async () => {
  await renderRoute(
    `/?districtId=${districtId}&tagIds=${tagId}&quickTagCode=NEW&sort=PRICE_DESC&page=1`,
  );

  expect(await screen.findByRole("button", { name: "选择行政区，青羊区" })).toBeDefined();
  expect(screen.getByRole("button", { name: "近期发布" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(screen.getByRole("button", { name: "排序方式，价格从高到低" })).toBeDefined();
  expect(await screen.findByText("第 2 / 3 页")).toBeDefined();
  expect(requests.at(-1)?.searchParams.getAll("tagIds")).toEqual([tagId]);
});

it("应用抽屉中多选标签和营业状态时应同步 URL 与列表请求并返回首页", async () => {
  const router = await renderRoute("/?page=1");
  await screen.findByRole("button", { name: "近期发布" });

  fireEvent.click(screen.getByRole("button", { name: "高级筛选" }));
  const drawer = within(await screen.findByRole("dialog", { name: "高级筛选" }));
  fireEvent.click(await drawer.findByRole("radio", { name: "青羊区" }));
  fireEvent.click(drawer.getByRole("radio", { name: "营业中" }));
  fireEvent.click(drawer.getByRole("checkbox", { name: "自然" }));
  fireEvent.click(drawer.getByRole("checkbox", { name: "优雅" }));
  fireEvent.click(drawer.getByRole("button", { name: "应用筛选" }));

  await waitFor(() =>
    expect(requests.at(-1)?.searchParams.getAll("tagIds")).toEqual([tagId, tagId2]),
  );
  expect(router.state.location.search).toMatchObject({
    districtId,
    availability: "OPEN",
    tagIds: [tagId, tagId2],
    page: 0,
  });
});

it("切换快捷标签和排序后翻页应保留已选条件", async () => {
  const router = await renderRoute("/");
  fireEvent.click(await screen.findByRole("button", { name: "近期发布" }));
  await waitFor(() => expect(requests.at(-1)?.searchParams.get("quickTagCode")).toBe("NEW"));
  fireEvent.click(screen.getByRole("button", { name: "排序方式，最新发布" }));
  fireEvent.click(await screen.findByRole("button", { name: "价格从低到高" }));
  await waitFor(() => expect(requests.at(-1)?.searchParams.get("sort")).toBe("PRICE_ASC"));
  fireEvent.click(await screen.findByRole("button", { name: "下一页" }));

  await waitFor(() =>
    expect(router.state.location.search).toMatchObject({
      page: 1,
      quickTagCode: "NEW",
      sort: "PRICE_ASC",
    }),
  );
});

it("按下重置应同时清除 URL 和请求中的筛选条件", async () => {
  const router = await renderRoute(
    `/?districtId=${districtId}&tagIds=${tagId}&quickTagCode=NEW&sort=TIME_ASC&availability=RESTING&page=1`,
  );
  fireEvent.click(await screen.findByRole("button", { name: /高级筛选/ }));
  fireEvent.click(await screen.findByRole("button", { name: "重置" }));

  await waitFor(() => expect(requests.at(-1)?.searchParams.get("sort")).toBe("TIME_DESC"));
  expect(requests.at(-1)?.searchParams.has("districtId")).toBe(false);
  expect(router.state.location.search).toEqual({ sort: "TIME_DESC", page: 0, size: 20 });
});

it("打开过深的分页链接时请求偏移应限制在一万以内", async () => {
  await renderRoute("/?page=101&size=100");

  await screen.findByRole("link", { name: /CD-101/ });
  const query = requests.at(-1)?.searchParams;
  expect(query?.get("page")).toBe("100");
  expect(query?.get("size")).toBe("100");
});
