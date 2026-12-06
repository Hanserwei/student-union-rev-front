import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { catalogServer, collectionFixture } from "./catalog-fixtures";
import { chooseOption } from "./choose-option";
import { cityFixture } from "./operations-server";
import { renderRoute } from "./render-route";

const server = catalogServer();
const secondId = "53c3d15e-8cf9-4e1a-89a3-6c26ab5e8f11";

it("专区列表页支持按所选城市独立调整专区排序，且新建专区表单不再出现排序输入框", async () => {
  let payload: unknown;
  let hasCityHeader: boolean | undefined;
  const second = {
    ...collectionFixture,
    id: secondId,
    title: "新锐合集",
    slug: "fresh",
    sortOrder: 2,
    version: 5,
  };
  server.use(
    http.get("*/api/v1/admin/collections", () =>
      HttpResponse.json({ items: [collectionFixture, second], totalElements: 2 }),
    ),
    http.patch("*/api/v1/admin/collections/order", async ({ request }) => {
      hasCityHeader = request.headers.has("X-City-Code");
      payload = await request.json();
      return HttpResponse.json([second, collectionFixture]);
    }),
  );

  await renderRoute("/admin/collections?cityCode=cd");
  fireEvent.click(await screen.findByRole("button", { name: "调整排序" }));

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(await dialog.findByRole("button", { name: "上移 新锐合集" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(payload).toEqual({
      cityCode: "cd",
      items: [
        { id: secondId, expectedVersion: 5, sortOrder: 0 },
        { id: collectionFixture.id, expectedVersion: collectionFixture.version, sortOrder: 1 },
      ],
    }),
  );
  expect(hasCityHeader).toBe(false);
});

it("新建专区表单不再展示手动排序输入框", async () => {
  await renderRoute("/admin/collections/new?cityCode=cd");
  await screen.findByLabelText("专区名称");
  expect(screen.queryByLabelText("展示排序")).toBeNull();
});

it("切换城市再返回时从当前顺序开始，不恢复先前的排序草稿", async () => {
  server.use(
    http.get("*/api/v1/admin/regions/cities", () =>
      HttpResponse.json([cityFixture, { ...cityFixture, code: "cq", name: "重庆" }]),
    ),
    http.get("*/api/v1/admin/collections", ({ request }) => {
      const cd = new URL(request.url).searchParams.get("cityCode") === "cd";
      const items = cd
        ? [collectionFixture, { ...collectionFixture, id: secondId, title: "新锐合集" }]
        : [];
      return HttpResponse.json({ items, totalElements: items.length });
    }),
  );
  await renderRoute("/admin/collections?cityCode=cd");
  fireEvent.click(await screen.findByRole("button", { name: "调整排序" }));
  fireEvent.click(await screen.findByRole("button", { name: "上移 新锐合集" }));

  await chooseOption("所属城市", "重庆");
  await screen.findByText("该城市暂无专区。");
  await chooseOption("所属城市", "成都");

  expect(await screen.findByText("共 2 项 · 顺序未变化")).toBeDefined();
  expect(screen.getByRole("button", { name: "保存排序" })).toHaveProperty("disabled", true);
});
