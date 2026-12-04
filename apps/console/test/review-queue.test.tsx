import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { renderRoute } from "./render-route";
import { listingId, reportId, reviewServer } from "./review-fixture";

const server = reviewServer();
it("分享的报告筛选应按显式城市、状态、档案与布尔条件还原，修改筛选时重置页码", async () => {
  const reads: URL[] = [];
  const cities: (string | null)[] = [];
  server.use(
    http.get("*/api/v1/review/reports", ({ request }) => {
      reads.push(new URL(request.url));
      cities.push(request.headers.get("X-City-Code"));
      return HttpResponse.json({
        items: [
          {
            reportId,
            displayCode: "BJ-1",
            excerpt: "分享队列记录",
            evidenceCount: 1,
            anonymous: false,
            guestSubmission: false,
            pinned: false,
            version: 2,
          },
        ],
        totalElements: 35,
      } satisfies components["schemas"]["PageResultReviewQueueItem"]);
    }),
    http.get("*/api/v1/review/reports/stats", () =>
      HttpResponse.json({
        approvedTodayCount: 0,
        pendingCount: 0,
        pendingWithEvidenceCount: 0,
        revokedCount: 0,
      } satisfies components["schemas"]["ReviewStats"]),
    ),
  );
  const router = await renderRoute(
    `/review/reports?reviewCity=bj&reviewStatus=ALL&complianceStatus=VERIFIED&listingId=${listingId}&hasEvidence=true&pinned=false&page=1&size=10`,
  );
  expect(await screen.findByText("分享队列记录")).toBeDefined();
  expect(cities[0]).toBe("bj");
  expect(Object.fromEntries(reads[0]?.searchParams ?? [])).toMatchObject({
    reviewStatus: "ALL",
    complianceStatus: "VERIFIED",
    listingId,
    hasEvidence: "true",
    pinned: "false",
    page: "1",
    size: "10",
  });

  fireEvent.change(screen.getByRole("combobox", { name: "审核状态" }), {
    target: { value: "REJECTED" },
  });

  await waitFor(() =>
    expect(router.state.location.search).toMatchObject({
      reviewCity: "bj",
      reviewStatus: "REJECTED",
      page: 0,
    }),
  );
  await waitFor(() => expect(reads.at(-1)?.searchParams.get("page")).toBe("0"));
});
