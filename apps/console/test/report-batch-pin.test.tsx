import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach, expect, it } from "vitest";
import { cityFixture, operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";

const server = operationsServer();

const pinnableReport: components["schemas"]["AdminReportRow"] = {
  reportId: "62ab020e-997d-4272-8135-ef8835037f24",
  displayCode: "CD-12",
  stageName: "白露",
  cityCode: "cd",
  reviewStatus: "APPROVED",
  complianceStatus: "VERIFIED",
  evidenceCount: 1,
  pinned: false,
  version: 5,
};

const unpinnableReport: components["schemas"]["AdminReportRow"] = {
  reportId: "72ab020e-997d-4272-8135-ef8835037f25",
  displayCode: "CD-13",
  stageName: "寒露",
  cityCode: "cd",
  reviewStatus: "PENDING_REVIEW",
  complianceStatus: "PENDING",
  evidenceCount: 0,
  pinned: false,
  version: 2,
};

beforeEach(() =>
  server.use(
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([cityFixture])),
    http.get("*/api/v1/admin/reports/stats", () =>
      HttpResponse.json({
        approvedCount: 1,
        approvedTodayCount: 1,
        pendingCount: 1,
        pendingWithEvidenceCount: 0,
        rejectedCount: 0,
        revokedCount: 0,
      }),
    ),
  ),
);

it("全站报告置顶仅允许勾选已通过且合规有效行，批量置顶提交不带 X-City-Code 并刷新列表", async () => {
  let pinned = false;
  let capturedBody: unknown;
  let capturedCityHeader: string | null = null;

  server.use(
    http.get("*/api/v1/admin/reports", () =>
      HttpResponse.json({
        items: [{ ...pinnableReport, pinned }, unpinnableReport],
        totalElements: 2,
      }),
    ),
    http.post("*/api/v1/admin/reports/batch-pin", async ({ request }) => {
      capturedCityHeader = request.headers.get("X-City-Code");
      capturedBody = await request.json();
      pinned = true;
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: pinnableReport.reportId ?? "", status: "SUCCEEDED", version: 6 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/reports?cityCode=cd");
  await screen.findByText("白露");

  const checkboxes = screen.getAllByRole("checkbox");
  // 第 1 行可置顶，第 2 行未通过审核必须禁用勾选。
  expect(checkboxes[1]).toHaveProperty("disabled", false);
  expect(checkboxes[2]).toHaveProperty("disabled", true);

  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量置顶" }));

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "确认批量置顶报告" }));

  await waitFor(() =>
    expect(capturedBody).toEqual({
      cityCode: "cd",
      pinned: true,
      items: [{ id: pinnableReport.reportId, expectedVersion: 5 }],
    }),
  );
  expect(capturedCityHeader).toBeNull();
  expect(await screen.findByText("已置顶")).toBeDefined();
});
