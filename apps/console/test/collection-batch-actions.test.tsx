import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { catalogServer, collectionFixture, listingFixture } from "./catalog-fixtures";
import { renderRoute } from "./render-route";

const server = catalogServer();

const secondCollection: components["schemas"]["AdminCollectionRow"] = {
  id: "821073a3-bdb9-473b-9ab1-6c8dc951a290",
  cityCode: "cd",
  title: "口碑推荐",
  slug: "featured",
  ruleMode: "MANUAL",
  sortOrder: 2,
  version: 4,
  publishStatus: "PUBLISHED",
};

it("专区列表支持批量发布、批量下架与批量删除（带理由与部分失败回执）", async () => {
  let publishBody: unknown;
  let unpublishBody: unknown;
  let deleteBody: unknown;
  let cityHeader: string | null = null;

  server.use(
    http.get("*/api/v1/admin/collections", () =>
      HttpResponse.json({
        items: [collectionFixture, secondCollection],
        totalElements: 2,
      }),
    ),
    http.post("*/api/v1/admin/collections/batch-publish", async ({ request }) => {
      cityHeader = request.headers.get("X-City-Code");
      publishBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: [
          { id: collectionFixture.id, status: "SUCCEEDED", version: 8 },
          { id: secondCollection.id ?? "", status: "SUCCEEDED", version: 5 },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/collections/batch-unpublish", async ({ request }) => {
      unpublishBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: secondCollection.id ?? "", status: "SUCCEEDED", version: 5 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/collections/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: collectionFixture.id, status: "SUCCEEDED", version: 8 },
          {
            id: secondCollection.id ?? "",
            status: "FAILED",
            errorCode: "BUSINESS_ERROR",
            detail: "请先下架后再删除专区",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/collections?cityCode=cd");
  await screen.findByText("口碑推荐");

  // 批量发布
  const boxes = screen.getAllByRole("checkbox");
  fireEvent.click(boxes[1] as HTMLElement);
  fireEvent.click(boxes[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量发布" }));
  const publishDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(publishDialog.getByRole("button", { name: "确认批量发布专区" }));

  await waitFor(() =>
    expect(publishBody).toEqual({
      cityCode: "cd",
      items: [
        { id: collectionFixture.id, expectedVersion: 7 },
        { id: secondCollection.id, expectedVersion: 4 },
      ],
    }),
  );
  expect(cityHeader).toBeNull();

  // 批量下架
  const boxes2 = screen.getAllByRole("checkbox");
  fireEvent.click(boxes2[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量下架" }));
  const unpublishDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(unpublishDialog.getByRole("button", { name: "确认批量下架专区" }));
  await waitFor(() =>
    expect(unpublishBody).toEqual({
      cityCode: "cd",
      items: [{ id: secondCollection.id, expectedVersion: 4 }],
    }),
  );

  // 批量删除（含部分失败）
  const boxes3 = screen.getAllByRole("checkbox");
  fireEvent.click(boxes3[1] as HTMLElement);
  fireEvent.click(boxes3[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量删除" }));
  const reasonDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(reasonDialog.getByLabelText("操作理由"), { target: { value: "清理旧专区" } });
  fireEvent.click(reasonDialog.getByRole("button", { name: "确认批量删除专区" }));

  await waitFor(() =>
    expect(deleteBody).toEqual({
      cityCode: "cd",
      reason: "清理旧专区",
      items: [
        { id: collectionFixture.id, expectedVersion: 7 },
        { id: secondCollection.id, expectedVersion: 4 },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量删除专区结果")).toBeDefined();
  expect(resultDialog.getByText("口碑推荐")).toBeDefined();
  expect(resultDialog.getByText("请先下架后再删除专区")).toBeDefined();
});

it("专区详情手工选档支持全选当前页未选入、批量选入、批量移除与清空已选，并维持连续 sortOrder", async () => {
  const listingB: components["schemas"]["AdminListingRow"] = {
    ...listingFixture,
    id: "331073a3-bdb9-473b-9ab1-6c8dc951a296",
    displayCode: "CD-013",
    stageName: "白露",
  };
  const listingC: components["schemas"]["AdminListingRow"] = {
    ...listingFixture,
    id: "431073a3-bdb9-473b-9ab1-6c8dc951a297",
    displayCode: "CD-014",
    stageName: "霜降",
  };
  let currentDetail: components["schemas"]["AdminCollectionDetail"] = {
    ...collectionFixture,
    ruleMode: "MANUAL",
    manualListings: [],
  };
  let savedPayload: components["schemas"]["UpdateCollectionRequest"] | undefined;

  server.use(
    http.get(`*/api/v1/admin/collections/${collectionFixture.id}`, () =>
      HttpResponse.json(currentDetail),
    ),
    http.get("*/api/v1/admin/listings", () =>
      HttpResponse.json({
        items: [listingFixture, listingB, listingC],
        totalElements: 3,
      }),
    ),
    http.put(`*/api/v1/admin/collections/${collectionFixture.id}`, async ({ request }) => {
      savedPayload = (await request.json()) as components["schemas"]["UpdateCollectionRequest"];
      currentDetail = {
        ...currentDetail,
        manualListings: savedPayload.manualListings ?? [],
        version: currentDetail.version + 1,
      };
      return HttpResponse.json(currentDetail);
    }),
  );

  await renderRoute(`/admin/collections/${collectionFixture.id}?cityCode=cd`);
  await screen.findByText("CD-014 · 霜降");

  // 全选当前页未选入并批量选入 3 条
  fireEvent.click(screen.getByRole("button", { name: "全选当前页未选入" }));
  fireEvent.click(screen.getByRole("button", { name: "批量选入（3）" }));

  expect(screen.getByText("1. CD-012 · 青岚")).toBeDefined();
  expect(screen.getByText("2. CD-013 · 白露")).toBeDefined();
  expect(screen.getByText("3. CD-014 · 霜降")).toBeDefined();

  // 勾选右侧第 1 条和第 3 条并批量移除，保留 CD-013 且 sortOrder 归零
  fireEvent.click(screen.getByRole("checkbox", { name: "勾选已选 CD-012 · 青岚" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "勾选已选 CD-014 · 霜降" }));
  fireEvent.click(screen.getByRole("button", { name: "批量移除（2）" }));

  expect(screen.getByText("1. CD-013 · 白露")).toBeDefined();

  // 保存时验证连续 sortOrder
  fireEvent.click(screen.getByRole("button", { name: "保存专区" }));
  await waitFor(() =>
    expect(savedPayload?.manualListings).toEqual([{ listingId: listingB.id, sortOrder: 0 }]),
  );

  // 等待保存后详情刷新完成，验证清空已选带二次确认弹窗
  fireEvent.click(await screen.findByRole("button", { name: "清空已选" }));
  const confirmDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(confirmDialog.getByRole("button", { name: "确认清空" }));
  await waitFor(() => expect(screen.getByText("尚未选入档案。")).toBeDefined());
});
