import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { catalogServer, collectionFixture, listingFixture } from "./catalog-fixtures";
import { chooseOption } from "./choose-option";
import { renderRoute } from "./render-route";

const server = catalogServer();
it("专区列表应从 URL 还原城市和发布状态", async () => {
  const read = vi.fn();
  server.use(
    http.get("*/api/v1/admin/collections", ({ request }) => {
      const params = new URL(request.url).searchParams;
      read(params.get("cityCode"), params.get("publishStatus"), request.headers.get("X-City-Code"));
      return HttpResponse.json({ items: [collectionFixture], totalElements: 1 });
    }),
  );
  await renderRoute("/admin/collections?cityCode=cd&publishStatus=DRAFT");
  expect(await screen.findByRole("link", { name: "本周精选" })).toBeDefined();
  expect(screen.getByRole("combobox", { name: "发布状态" }).textContent).toBe("草稿");
  expect(read).toHaveBeenCalledWith("cd", "DRAFT", null);
});
it("手工专区创建时应按用户调整后的顺序保存同城档案", async () => {
  const second = {
    ...listingFixture,
    id: "b01aa5dc-0af7-4420-82ca-dd3e3f4b9591",
    displayCode: "CD-020",
  };
  const save = vi.fn(),
    read = vi.fn();
  server.use(
    http.get("*/api/v1/admin/listings", ({ request }) => {
      read(new URL(request.url).searchParams.get("cityCode"));
      return HttpResponse.json({ items: [listingFixture, second], totalElements: 2 });
    }),
    http.post("*/api/v1/admin/collections", async ({ request }) => {
      save(await request.json());
      return HttpResponse.json(collectionFixture, { status: 201 });
    }),
  );
  await renderRoute("/admin/collections/new?cityCode=cd");
  fireEvent.change(await screen.findByLabelText("专区名称"), { target: { value: "本周精选" } });
  fireEvent.change(screen.getByLabelText("专区路径"), { target: { value: "weekly" } });
  await chooseOption("选档方式", "手工专区");
  const buttons = await screen.findAllByRole("button", { name: "选入" });
  for (const b of buttons) fireEvent.click(b);
  const moves = screen.getAllByRole("button", { name: "上移" });
  const up = moves.at(-1);
  if (!up) throw Error("选档列表缺少上移按钮");
  fireEvent.click(up);
  fireEvent.click(screen.getByRole("button", { name: "创建专区" }));
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        cityCode: "cd",
        ruleMode: "MANUAL",
        tagIds: [],
        manualListings: [
          { listingId: second.id, sortOrder: 0 },
          { listingId: listingFixture.id, sortOrder: 1 },
        ],
      }),
    ),
  );
  expect(read).toHaveBeenCalledWith("cd");
});
it("保存专区后发布应使用服务端返回的新版本", async () => {
  const save = vi.fn(),
    publication = vi.fn();
  server.use(
    http.put("*/api/v1/admin/collections/:id", async ({ request }) => {
      save(await request.json());
      return HttpResponse.json({ ...collectionFixture, title: "更新精选", version: 8 });
    }),
    http.post("*/api/v1/admin/collections/:id/publish", async ({ request }) => {
      publication(await request.json());
      return HttpResponse.json({
        ...collectionFixture,
        title: "更新精选",
        publishStatus: "PUBLISHED",
        version: 9,
      });
    }),
  );
  await renderRoute(`/admin/collections/${collectionFixture.id}`);
  fireEvent.change(await screen.findByLabelText("专区名称"), { target: { value: "更新精选" } });
  fireEvent.click(screen.getByRole("button", { name: "保存专区" }));
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ title: "更新精选", expectedVersion: 7 }),
    ),
  );
  await screen.findByRole("heading", { name: "更新精选" });
  fireEvent.click(screen.getByRole("button", { name: "发布专区" }));
  await waitFor(() =>
    expect(publication).toHaveBeenCalledWith({ cityCode: "cd", expectedVersion: 8 }),
  );
  expect(await screen.findByRole("button", { name: "下架专区" })).toBeDefined();
});
it("创建专区遇到路径重复时应允许改用新路径重提", async () => {
  const saves = vi.fn();
  server.use(
    http.post("*/api/v1/admin/collections", async ({ request }) => {
      saves(await request.json());
      return saves.mock.calls.length === 1
        ? HttpResponse.json(
            { code: "CONFLICT", detail: "同城路径重复" },
            { status: 409, headers: { "Content-Type": "application/problem+json" } },
          )
        : HttpResponse.json(collectionFixture, { status: 201 });
    }),
  );
  await renderRoute("/admin/collections/new?cityCode=cd");
  fireEvent.change(await screen.findByLabelText("专区名称"), { target: { value: "精选" } });
  fireEvent.change(screen.getByLabelText("专区路径"), { target: { value: "weekly" } });
  fireEvent.click(screen.getByRole("button", { name: "创建专区" }));
  await screen.findByRole("alert");
  fireEvent.change(screen.getByLabelText("专区路径"), { target: { value: "weekly-new" } });
  fireEvent.click(screen.getByRole("button", { name: "创建专区" }));
  await waitFor(() =>
    expect(saves).toHaveBeenLastCalledWith(expect.objectContaining({ slug: "weekly-new" })),
  );
});
