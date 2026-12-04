import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { catalogServer, listingFixture } from "./catalog-fixtures";
import { districtFixture } from "./operations-server";
import { renderRoute } from "./render-route";

const server = catalogServer();
it("选择城市后应写入筛选 URL，并以查询参数请求同城车库", async () => {
  const read = vi.fn();
  server.use(
    http.get("*/api/v1/admin/listings", ({ request }) => {
      read(new URL(request.url).searchParams.get("cityCode"), request.headers.get("X-City-Code"));
      return HttpResponse.json({ items: [listingFixture], totalElements: 1 });
    }),
  );
  const router = await renderRoute("/admin/listings");
  fireEvent.change(await screen.findByLabelText("城市筛选"), { target: { value: "cd" } });
  await waitFor(() => expect(read).toHaveBeenCalledWith("cd", null));
  expect(router.state.location.search).toMatchObject({ cityCode: "cd", page: 0 });
});
it("创建档案应提交显式城市和已选行政区，并打开新档案", async () => {
  const save = vi.fn();
  server.use(
    http.post("*/api/v1/admin/listings", async ({ request }) => {
      save(await request.json());
      return HttpResponse.json({ id: listingFixture.id, version: 3 }, { status: 201 });
    }),
  );
  const router = await renderRoute("/admin/listings/new?cityCode=cd");
  fireEvent.change(await screen.findByLabelText("行政区"), {
    target: { value: districtFixture.id },
  });
  fireEvent.change(screen.getByLabelText("档案编号"), { target: { value: "CD-012" } });
  fireEvent.change(screen.getByLabelText("花名"), { target: { value: "青岚" } });
  fireEvent.click(screen.getByRole("button", { name: "创建档案" }));
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        cityCode: "cd",
        districtId: districtFixture.id,
        profile: expect.objectContaining({ age: null, heightCm: null }),
      }),
    ),
  );
  await waitFor(() =>
    expect(router.state.location.pathname).toBe(`/admin/listings/${listingFixture.id}`),
  );
});
it("整包修订遇到版本冲突后应先保留草稿，显式刷新才加载新版本", async () => {
  let version = 3;
  const save = vi.fn();
  server.use(
    http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () =>
      HttpResponse.json({
        ...listingFixture,
        stageName: version === 3 ? "旧花名" : "新版花名",
        version,
      }),
    ),
    http.put("*/api/v1/admin/listings/:id", async ({ request }) => {
      save(await request.json());
      version = 4;
      return HttpResponse.json(
        { code: "CONFLICT", detail: "版本冲突" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );
  await renderRoute(`/admin/listings/${listingFixture.id}?cityCode=cd`);
  fireEvent.change(await screen.findByLabelText("花名"), { target: { value: "本地草稿" } });
  fireEvent.click(screen.getByRole("button", { name: "保存档案资料" }));
  await screen.findByText("数据版本已过期，已被他人修改");
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ expectedVersion: 3 }));
  expect(screen.getByLabelText("花名")).toHaveProperty("value", "本地草稿");
  fireEvent.click(screen.getByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.getByLabelText("花名")).toHaveProperty("value", "新版花名"));
});
it("下架档案时空白理由应阻止提交", async () => {
  await renderRoute(`/admin/listings/${listingFixture.id}?cityCode=cd&tab=operations`);
  fireEvent.click(await screen.findByRole("button", { name: "下架档案" }));
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "   " } });
  expect(screen.getByRole("button", { name: "确认下架档案" })).toHaveProperty("disabled", true);
});
