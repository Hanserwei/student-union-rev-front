import type { components } from "@student-union/api-client";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { renderRoute } from "./render-route";

const reportId = "c7cdbdf3-232c-45db-859a-c72bcca82b27",
  assetId = "e37d7280-70c1-4f75-a454-17fd5a16b5ef";
const report = {
  reportId,
  status: "PENDING_REVIEW",
  complianceStatus: "PENDING",
  pinned: false,
  anonymous: false,
  authorizedMediaBonus: false,
  guestSubmission: false,
  hasVerifiedEvidence: false,
  evidences: [{ assetId, processingStatus: "READY", sizeBytes: 12 }],
  version: 3,
} satisfies components["schemas"]["ReviewReportDetail"];
const worker = setupWorker(
  http.get("*/api/v1/me", () => HttpResponse.json({ roles: ["REVIEWER"], favoriteCount: 0 })),
  http.get("*/api/v1/review/cities", () =>
    HttpResponse.json([
      { cityCode: "cd", name: "成都" },
      { cityCode: "bj", name: "北京" },
    ]),
  ),
  http.get("*/api/v1/review/reports", () =>
    HttpResponse.json({ items: [{ reportId, evidenceCount: 1, pinned: false }], totalElements: 1 }),
  ),
  http.get("*/api/v1/review/reports/stats", () =>
    HttpResponse.json({
      pendingCount: 1,
      pendingWithEvidenceCount: 1,
      approvedTodayCount: 0,
      revokedCount: 0,
    }),
  ),
  http.get(`*/api/v1/review/reports/${reportId}`, () => HttpResponse.json(report)),
  http.get(`*/api/v1/review/reports/${reportId}/events`, () => HttpResponse.json([])),
);
beforeAll(() => worker.start({ quiet: true, onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  worker.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => worker.stop());

it.each([
  { entry: "从明确选站的队列打开详情", queue: true, city: "bj", base: "/api/v1/review/cities/bj" },
  { entry: "从未指定城市的深链打开详情", queue: false, city: "cd", base: "/api/v1/review" },
])("$entry 时应按授权城市读取凭证，关闭预览后释放内容", async ({ queue, city, base }) => {
  const read = vi.fn();
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  worker.use(
    http.get(`*${base}/reports/${reportId}/evidences/${assetId}/content`, ({ request }) => {
      read(request.headers.get("X-City-Code"), request.credentials, request.cache);
      return new HttpResponse(image, { headers: { "Content-Type": "image/png" } });
    }),
  );
  await renderRoute(queue ? "/review/reports?reviewCity=bj" : `/review/reports/${reportId}`);
  if (queue) fireEvent.click(await screen.findByRole("link", { name: "打开报告" }));

  fireEvent.click(await screen.findByRole("button", { name: "查看凭证 1" }));
  const preview = await screen.findByRole("img", { name: "私有凭证 PNG 预览" });
  const url = preview.getAttribute("src");
  fireEvent.click(screen.getByRole("button", { name: "关闭预览" }));

  expect(url).toMatch(/^blob:/);
  expect(read.mock.calls).toEqual([[city, "include", "no-store"]]);
  expect(revoke).toHaveBeenCalledWith(url);
});
