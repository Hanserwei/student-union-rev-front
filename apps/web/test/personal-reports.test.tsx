import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { detailServer } from "./fixtures/public-listing";
import { member } from "./fixtures/report-form";
import { renderRoute } from "./render-route";

const server = detailServer();

it("我的报告应按 URL 翻页展示驳回原因，并为通过的报告提供公开详情入口", async () => {
  const id = "711500fa-8529-4a46-b673-1dc205338ecc";
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json(member)),
    http.get("*/api/v1/me/reports", ({ request }) => {
      const page = new URL(request.url).searchParams.get("page");
      return HttpResponse.json({
        totalElements: 2,
        items: [
          {
            reportId: id,
            anonymous: true,
            recommendationRating: 2,
            valueRating: 2,
            evidenceCount: 1,
            reviewStatus: page === "0" ? "REJECTED" : "APPROVED",
            rejectionReason: page === "0" ? "凭证不够清晰" : null,
            listing: {
              displayCode: "CD-101",
              stageName: "江岸",
              cityCode: "cd",
              verifiedBadge: false,
            },
          },
        ],
      } satisfies components["schemas"]["PageResultPersonalReport"]);
    }),
  );
  const router = await renderRoute("/me/reports?size=1");

  expect(await screen.findByText("凭证不够清晰")).toBeDefined();
  expect(screen.getByText("已驳回")).toBeDefined();
  expect(screen.queryByRole("link", { name: "阅读公开报告" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "下一页" }));

  expect((await screen.findByRole("link", { name: "阅读公开报告" })).getAttribute("href")).toBe(
    `/reports/${id}`,
  );
  expect(router.state.location.search).toMatchObject({ page: 1, size: 1 });
});
