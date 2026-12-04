import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();
const card = {
  title: "周末漫游",
  slug: "weekend",
  matchingCount: 21,
  sortOrder: 1,
  description: "近郊的公开档案",
} satisfies components["schemas"]["CollectionCard"];

it("从专区列表进入专题时展示匹配数量与首页档案", async () => {
  server.use(
    http.get("*/api/v1/public/collections", () => HttpResponse.json([card])),
    http.get("*/api/v1/public/collections/weekend", () =>
      HttpResponse.json({
        collection: card,
        listings: {
          totalElements: 21,
          items: [{ stageName: "岸边", displayCode: "CD-300", verifiedBadge: false }],
        },
      } satisfies components["schemas"]["CollectionDetail"]),
    ),
  );
  await renderRoute("/collections");
  fireEvent.click(await screen.findByRole("link", { name: /周末漫游/ }));

  expect(await screen.findByText("岸边")).toBeDefined();
  expect(screen.getByText("21 份档案")).toBeDefined();
});

it("专区切换到下一页时按 URL 页码加载档案并保留标题", async () => {
  server.use(
    http.get("*/api/v1/public/collections/weekend", () =>
      HttpResponse.json({
        collection: card,
        listings: {
          totalElements: 21,
          items: [{ stageName: "首页", displayCode: "CD-300", verifiedBadge: false }],
        },
      } satisfies components["schemas"]["CollectionDetail"]),
    ),
    http.get("*/api/v1/public/collections/weekend/listings", ({ request }) =>
      HttpResponse.json({
        totalElements: 21,
        items: [
          {
            stageName: `页码${new URL(request.url).searchParams.get("page")}`,
            displayCode: "CD-320",
            verifiedBadge: false,
          },
        ],
      } satisfies components["schemas"]["PageResultListingCardResponse"]),
    ),
  );
  const router = await renderRoute("/collections/weekend");
  fireEvent.click(await screen.findByRole("button", { name: "下一页" }));

  expect(await screen.findByText("页码1")).toBeDefined();
  expect(router.state.location.search.page).toBe(1);
  expect(screen.getByRole("heading", { name: card.title })).toBeDefined();
});
