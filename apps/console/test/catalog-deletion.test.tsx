import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { catalogServer, collectionFixture, listingFixture } from "./catalog-fixtures";
import { chooseRowAction, expectRowActionDisabled } from "./choose-option";
import { renderRoute } from "./render-route";

const server = catalogServer();

it("车库列表对已发布档案禁用删除，草稿档案支持受控删除并携带 cityCode 与版本", async () => {
  const draftListing: components["schemas"]["AdminListingRow"] = {
    id: "131073a3-bdb9-473b-9ab1-6c8dc951a296",
    cityCode: "cd",
    displayCode: "CD-099",
    stageName: "星河",
    availabilityStatus: "PAUSED",
    complianceStatus: "PENDING",
    publishStatus: "DRAFT",
    version: 4,
  };
  let rows: components["schemas"]["AdminListingRow"][] = [listingFixture, draftListing];
  let deleted: { cityParam: string | null; header: string | null; body: unknown } | undefined;
  server.use(
    http.get("*/api/v1/admin/listings", () =>
      HttpResponse.json({ items: rows, totalElements: rows.length }),
    ),
    http.delete("*/api/v1/admin/listings/:listingId", async ({ request, params }) => {
      deleted = {
        cityParam: new URL(request.url).searchParams.get("cityCode"),
        header: request.headers.get("X-City-Code"),
        body: await request.json(),
      };
      rows = rows.filter((r) => r.id !== params.listingId);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await renderRoute("/admin/listings?cityCode=cd");
  await expectRowActionDisabled("删除档案", "CD-012");

  await chooseRowAction("删除档案", "CD-099");
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "重复建档清理" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除档案" }));

  await waitFor(() =>
    expect(deleted).toEqual({
      cityParam: "cd",
      header: null,
      body: { cityCode: "cd", expectedVersion: 4, reason: "重复建档清理" },
    }),
  );
  await waitFor(() => expect(screen.queryByText("CD-099")).toBeNull());
});

it("档案详情页运营操作 Tab 删除下架档案后跳回列表并保留城市参数，409 冲突展示提示", async () => {
  let detail: components["schemas"]["AdminListingDetail"] = {
    ...listingFixture,
    publishStatus: "UNPUBLISHED",
    version: 5,
  };
  let attempts = 0;
  server.use(
    http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () => HttpResponse.json(detail)),
    http.delete(`*/api/v1/admin/listings/${listingFixture.id}`, async ({ request }) => {
      attempts += 1;
      const body = (await request.json()) as components["schemas"]["CatalogDeletionRequest"];
      if (attempts === 1) {
        detail = { ...detail, version: 6 };
        return HttpResponse.json(
          { code: "CONFLICT", detail: "版本冲突，请刷新后重试" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      expect(body).toEqual({ cityCode: "cd", expectedVersion: 6, reason: "档案永久撤销" });
      return new HttpResponse(null, { status: 204 });
    }),
  );

  const router = await renderRoute(
    `/admin/listings/${listingFixture.id}?cityCode=cd&tab=operations`,
  );
  fireEvent.click(await screen.findByRole("button", { name: "删除档案" }));
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "档案永久撤销" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除档案" }));
  fireEvent.click(await screen.findByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  fireEvent.click(await screen.findByRole("button", { name: "删除档案" }));
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "档案永久撤销" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除档案" }));

  await waitFor(() => expect(router.state.location.pathname).toBe("/admin/listings"));
  expect(router.state.location.search).toMatchObject({ cityCode: "cd" });
});

it("专区列表与详情页支持受控删除，已发布专区禁用删除，详情删除后返回专区列表", async () => {
  const publishedCollection: components["schemas"]["AdminCollectionRow"] = {
    ...collectionFixture,
    id: "821073a3-bdb9-473b-9ab1-6c8dc951a290",
    title: "已发布专区",
    slug: "published-col",
    publishStatus: "PUBLISHED",
  };
  let deletedBody: unknown;
  server.use(
    http.get("*/api/v1/admin/collections", () =>
      HttpResponse.json({ items: [publishedCollection, collectionFixture], totalElements: 2 }),
    ),
    http.delete(`*/api/v1/admin/collections/${collectionFixture.id}`, async ({ request }) => {
      deletedBody = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await renderRoute("/admin/collections?cityCode=cd");
  await expectRowActionDisabled("删除专区", "已发布专区");

  const router = await renderRoute(`/admin/collections/${collectionFixture.id}?cityCode=cd`);
  fireEvent.click(await screen.findByRole("button", { name: "删除专区" }));
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "专区活动结束" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除专区" }));

  await waitFor(() =>
    expect(deletedBody).toEqual({ cityCode: "cd", expectedVersion: 7, reason: "专区活动结束" }),
  );
  await waitFor(() => expect(router.state.location.pathname).toBe("/admin/collections"));
  expect(router.state.location.search).toMatchObject({ cityCode: "cd" });
});
