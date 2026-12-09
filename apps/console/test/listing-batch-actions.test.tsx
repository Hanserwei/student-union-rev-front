import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { catalogServer, listingFixture } from "./catalog-fixtures";
import { renderRoute } from "./render-route";

const server = catalogServer();

const secondListing: components["schemas"]["AdminListingRow"] = {
  id: "441073a3-bdb9-473b-9ab1-6c8dc951a296",
  cityCode: "cd",
  displayCode: "CD-013",
  stageName: "白露",
  availabilityStatus: "RESTING",
  complianceStatus: "VERIFIED",
  publishStatus: "DRAFT",
  version: 6,
};

it("车库档案列表支持批量发布与批量下架，完成后刷新列表与顶部 4 项统计卡片", async () => {
  let statsReads = 0;
  let publishedCount = 1;
  let publishBody: unknown;
  let publishCityHeader: string | null = null;
  let unpublishBody: unknown;

  server.use(
    http.get("*/api/v1/admin/listings/stats", () => {
      statsReads += 1;
      return HttpResponse.json({
        totalListings: 2,
        publishedListings: publishedCount,
        pendingComplianceListings: 0,
        openAvailabilityListings: 1,
      });
    }),
    http.get("*/api/v1/admin/listings", () =>
      HttpResponse.json({
        items: [listingFixture, secondListing],
        totalElements: 2,
      }),
    ),
    http.post("*/api/v1/admin/listings/batch-publish", async ({ request }) => {
      publishCityHeader = request.headers.get("X-City-Code");
      publishBody = await request.json();
      publishedCount = 2;
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: [
          { id: listingFixture.id, status: "SUCCEEDED", version: 4 },
          { id: secondListing.id ?? "", status: "SUCCEEDED", version: 7 },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/listings/batch-unpublish", async ({ request }) => {
      unpublishBody = await request.json();
      publishedCount = 0;
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: listingFixture.id, status: "SUCCEEDED", version: 5 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/listings?cityCode=cd");
  await screen.findByText("CD-013");
  const initialStatsReads = statsReads;

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[2] as HTMLElement);
  expect(screen.getByText("已选 2 项")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "批量发布" }));
  const publishDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(publishDialog.getByRole("button", { name: "确认批量发布档案" }));

  await waitFor(() =>
    expect(publishBody).toEqual({
      cityCode: "cd",
      items: [
        { id: listingFixture.id, expectedVersion: 3 },
        { id: secondListing.id, expectedVersion: 6 },
      ],
    }),
  );
  expect(publishCityHeader).toBeNull();
  await waitFor(() => expect(statsReads).toBeGreaterThan(initialStatsReads));

  // 重新勾选第一项并执行批量下架（需填写理由）
  const checkboxesAfter = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxesAfter[1] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量下架" }));
  const unpublishDialog = within(await screen.findByRole("dialog"));
  expect(unpublishDialog.getByRole("button", { name: "确认批量下架档案" })).toHaveProperty(
    "disabled",
    true,
  );
  fireEvent.change(unpublishDialog.getByLabelText("操作理由"), {
    target: { value: "暂停对外展示" },
  });
  fireEvent.click(unpublishDialog.getByRole("button", { name: "确认批量下架档案" }));

  await waitFor(() =>
    expect(unpublishBody).toEqual({
      cityCode: "cd",
      reason: "暂停对外展示",
      items: [{ id: listingFixture.id, expectedVersion: 3 }],
    }),
  );
});

it("车库档案列表支持批量切换营业状态（OPEN / RESTING / UNKNOWN）", async () => {
  let availabilityBody: unknown;

  server.use(
    http.get("*/api/v1/admin/listings", () =>
      HttpResponse.json({
        items: [listingFixture, secondListing],
        totalElements: 2,
      }),
    ),
    http.post("*/api/v1/admin/listings/batch-availability", async ({ request }) => {
      availabilityBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: [
          { id: listingFixture.id, status: "SUCCEEDED", version: 4 },
          { id: secondListing.id ?? "", status: "SUCCEEDED", version: 7 },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/listings?cityCode=cd");
  await screen.findByText("CD-013");

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量切换营业状态" }));

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByRole("radio", { name: "休息中" }));
  fireEvent.click(dialog.getByRole("button", { name: "确认批量切换营业状态" }));

  await waitFor(() =>
    expect(availabilityBody).toEqual({
      cityCode: "cd",
      availabilityStatus: "RESTING",
      items: [
        { id: listingFixture.id, expectedVersion: 3 },
        { id: secondListing.id, expectedVersion: 6 },
      ],
    }),
  );
});

it("车库档案批量删除部分失败时应展示失败明细并仅保留失败项勾选", async () => {
  let rows: components["schemas"]["AdminListingRow"][] = [listingFixture, secondListing];
  let deleteBody: unknown;

  server.use(
    http.get("*/api/v1/admin/listings", () =>
      HttpResponse.json({ items: rows, totalElements: rows.length }),
    ),
    http.post("*/api/v1/admin/listings/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      rows = [listingFixture];
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: secondListing.id ?? "", status: "SUCCEEDED", version: 7 },
          {
            id: listingFixture.id,
            status: "FAILED",
            errorCode: "BUSINESS_ERROR",
            detail: "已发布档案不可直接删除，请先下架",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/listings?cityCode=cd");
  await screen.findByText("CD-013");

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量删除" }));

  const reasonDialog = within(await screen.findByRole("dialog"));
  expect(reasonDialog.getByText(/仅草稿或已下架且无关联报告的档案可删除/)).toBeDefined();
  fireEvent.change(reasonDialog.getByLabelText("操作理由"), { target: { value: "清理重复建档" } });
  fireEvent.click(reasonDialog.getByRole("button", { name: "确认批量删除档案" }));

  await waitFor(() =>
    expect(deleteBody).toEqual({
      cityCode: "cd",
      reason: "清理重复建档",
      items: [
        { id: listingFixture.id, expectedVersion: 3 },
        { id: secondListing.id, expectedVersion: 6 },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量删除档案结果")).toBeDefined();
  expect(resultDialog.getByText("CD-012 · 青岚")).toBeDefined();
  expect(resultDialog.getByText("已发布档案不可直接删除，请先下架")).toBeDefined();
  fireEvent.click(resultDialog.getByRole("button", { name: "关闭并刷新列表" }));

  await waitFor(() => expect(screen.queryByText("CD-013")).toBeNull());
  expect(screen.getByText("已选 1 项")).toBeDefined();
});
