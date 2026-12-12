import type { components } from "@student-union/api-client";
import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();

function showCard(listing: components["schemas"]["ListingCardResponse"]): void {
  server.use(
    http.get("*/api/v1/public/listings/search", () =>
      HttpResponse.json({
        results: { items: [listing], totalElements: 1 },
      } satisfies components["schemas"]["ListingSearchResponse"]),
    ),
  );
}

it("卡片仅显示两个有名称的标签，其余有效标签计入折叠数量", async () => {
  showCard({
    displayCode: "CD-101",
    verifiedBadge: true,
    tags: [" ", "摄影", "漫步", "周末", "工作室"].map((name) => ({ name, quickFilter: false })),
  });

  await renderRoute("/search?q=CD-101");

  const card = within(await screen.findByRole("link", { name: /CD-101/ }));
  expect(card.getByText("摄影")).toBeDefined();
  expect(card.getByText("漫步")).toBeDefined();
  expect(card.getByText("+2")).toBeDefined();
  expect(card.queryByText("周末")).toBeNull();
});

it("只有地标时不显示多余分隔符，起步价为零时仍显示数值", async () => {
  showCard({
    displayCode: "CD-102",
    verifiedBadge: false,
    districtName: "  ",
    landmark: "望江楼",
    minPriceAmount: 0,
  });

  await renderRoute("/search?q=CD-102");

  const card = within(await screen.findByRole("link", { name: /CD-102/ }));
  expect(card.getByText("望江楼")).toBeDefined();
  expect(card.getByText("¥0 起")).toBeDefined();
});
