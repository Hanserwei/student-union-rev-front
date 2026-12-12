import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { detailServer, reportsPath } from "./fixtures/public-listing";
import { renderRoute } from "./render-route";

const server = detailServer();
const reportId = "61dd64ce-9982-4aef-8596-2890f8b35271";

it("公开报告缺少年龄段时应隐藏该项并保留其他资料", async () => {
  server.use(
    http.get("*/api/v1/public/reports/:reportId", () =>
      HttpResponse.json({
        pinned: false,
        verifiedEvidence: false,
        anonymous: true,
        ageBracket: null,
        heightLabel: "约 170 cm",
        recommendationRating: 4,
        valueRating: 5,
      } satisfies components["schemas"]["PublicReportDetail"]),
    ),
  );

  await renderRoute(`/reports/${reportId}`);

  expect(await screen.findByText("约 170 cm")).toBeDefined();
  expect(screen.queryByText("年龄段")).toBeNull();
});

it("翻页后应按 URL 中的新页码读取后续报告摘要", async () => {
  server.use(
    http.get(reportsPath, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get("page"));
      return HttpResponse.json({
        totalElements: 2,
        items: [
          {
            id: reportId,
            experienceSummary: `报告摘要 ${page + 1}`,
            pinned: page === 0,
            verifiedEvidence: true,
            anonymous: true,
            recommendationRating: 4,
            valueRating: 5,
          },
        ],
      } satisfies components["schemas"]["PageResultPublicReportSummary"]);
    }),
  );
  const router = await renderRoute("/listings/CD-101?size=1");
  await screen.findByText("报告摘要 1");

  fireEvent.click(screen.getByRole("button", { name: "下一页" }));

  const summary = await screen.findByRole("link", { name: /报告摘要 2/ });
  expect(summary.getAttribute("href")).toBe(`/reports/${reportId}`);
  expect(router.state.location.search).toMatchObject({ page: 1, size: 1 });
});

it("匿名报告隐藏作者，同时展示独立的核验署名和时间", async () => {
  const verifiedAt = "2026-11-29T11:00:00Z";
  server.use(
    http.get("*/api/v1/public/reports/:reportId", () =>
      HttpResponse.json({
        pinned: false,
        verifiedEvidence: true,
        anonymous: true,
        author: null,
        ageBracket: "25–29 岁",
        recommendationRating: 4,
        valueRating: 5,
        publishedAt: "2026-12-01T00:00:00Z",
        verification: { displayLabel: "城市审核组", verifiedAt },
        listing: { displayCode: "CD-101", stageName: "江岸" },
        experienceText: "公开的体验正文",
      } satisfies components["schemas"]["PublicReportDetail"]),
    ),
  );

  await renderRoute(`/reports/${reportId}`);

  await screen.findByText("公开的体验正文");
  expect(screen.queryByText(/作者/)).toBeNull();
  expect(screen.getByText("核验署名 · 城市审核组")).toBeDefined();
  expect(screen.getByText(formatLocal(verifiedAt, undefined, "yyyy-MM-dd HH:mm"))).toBeDefined();
  expect(screen.getByRole("link", { name: /关联档案.*CD-101/ }).getAttribute("href")).toBe(
    "/listings/CD-101",
  );
});
