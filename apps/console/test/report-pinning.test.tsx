import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach, expect, it } from "vitest";
import { chooseOption } from "./choose-option";
import { cityFixture, operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";

const server = operationsServer();
const report = {
  reportId: "62ab020e-997d-4272-8135-ef8835037f24",
  displayCode: "CD-12",
  cityCode: "cd",
  reviewStatus: "APPROVED",
  complianceStatus: "VERIFIED",
  evidenceCount: 0,
  pinned: false,
  version: 5,
} satisfies components["schemas"]["AdminReportRow"];
beforeEach(() =>
  server.use(
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([cityFixture])),
    http.get("*/api/v1/admin/reports/stats", () =>
      HttpResponse.json({
        approvedCount: 1,
        approvedTodayCount: 1,
        pendingCount: 0,
        pendingWithEvidenceCount: 0,
        rejectedCount: 0,
        revokedCount: 0,
      }),
    ),
  ),
);
it("全站置顶遇到版本冲突后应重新读取报告并按新版本人工重试", async () => {
  let latest = 5;
  const writes: unknown[] = [];
  server.use(
    http.get("*/api/v1/admin/reports", () =>
      HttpResponse.json({ items: [{ ...report, version: latest }], totalElements: 1 }),
    ),
    http.patch("*/api/v1/admin/reports/:id/pin", async ({ request }) => {
      writes.push(await request.json());
      if (latest === 5) {
        latest = 6;
        return HttpResponse.json(
          { code: "CONFLICT", detail: "版本变更" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      return HttpResponse.json({ pinned: true, version: 7 });
    }),
  );
  await renderRoute("/admin/reports");
  fireEvent.click(await screen.findByRole("button", { name: "置顶" }));

  await screen.findByText("数据版本已过期，已被他人修改");
  expect(writes).toEqual([{ cityCode: "cd", pinned: true, expectedVersion: 5 }]);
  fireEvent.click(screen.getByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.queryByText("数据版本已过期，已被他人修改")).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: "置顶" }));
  await waitFor(() =>
    expect(writes[1]).toEqual({ cityCode: "cd", pinned: true, expectedVersion: 6 }),
  );
});
it("按审核状态筛选时应回到首页并保留城市范围", async () => {
  const gets: URL[] = [];
  server.use(
    http.get("*/api/v1/admin/reports", ({ request }) => {
      gets.push(new URL(request.url));
      return HttpResponse.json({
        items: [{ ...report, reviewStatus: "REJECTED" }],
        totalElements: 42,
      });
    }),
  );
  const router = await renderRoute("/admin/reports?cityCode=cd&page=1");
  await chooseOption("审核状态", "已驳回");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));
  await waitFor(() => expect(gets.at(-1)?.searchParams.get("reviewStatus")).toBe("REJECTED"));
  expect(router.state.location.search).toMatchObject({
    cityCode: "cd",
    reviewStatus: "REJECTED",
    page: 0,
  });
  expect(screen.queryByRole("button", { name: "置顶" })).toBeNull();
});
it("支持通过城市下拉筛选报告，并提供携带 reviewCity 的审核详情直达链接", async () => {
  const gets: URL[] = [];
  server.use(
    http.get("*/api/v1/admin/reports", ({ request }) => {
      gets.push(new URL(request.url));
      return HttpResponse.json({ items: [report], totalElements: 1 });
    }),
  );
  const router = await renderRoute("/admin/reports");
  const reviewLink = await screen.findByRole("link", { name: "查看审核详情" });
  expect(reviewLink.getAttribute("href")).toBe(`/review/reports/${report.reportId}?reviewCity=cd`);

  await screen.findByRole("combobox", { name: "城市筛选" });
  await chooseOption("城市筛选", "成都");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));
  await waitFor(() => expect(gets.at(-1)?.searchParams.get("cityCode")).toBe("cd"));
  expect(router.state.location.search).toMatchObject({ cityCode: "cd", page: 0 });
});
