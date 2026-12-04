import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { cityFixture, districtFixture } from "./operations-server";
import { regionServer } from "./region-fixtures";
import { renderRoute } from "./render-route";

const server = regionServer();
it("填写城市站点资料后应提交新城市并刷新列表", async () => {
  let cities: components["schemas"]["AdminCity"][] = [];
  server.use(
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json(cities)),
    http.post<never, components["schemas"]["CityCreation"]>(
      "*/api/v1/admin/regions/cities",
      async ({ request }) => {
        const body: components["schemas"]["CityCreation"] = await request.json();
        cities = [{ ...body, districtCount: 0, version: 1 }];
        return HttpResponse.json(cities[0], { status: 201 });
      },
    ),
  );
  await renderRoute("/admin/regions");
  fireEvent.click(await screen.findByRole("button", { name: "新建城市" }));
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("城市代码"), { target: { value: "wh" } });
  fireEvent.change(dialog.getByLabelText("城市名称"), { target: { value: "武汉" } });
  fireEvent.change(dialog.getByLabelText("站点域名"), { target: { value: "wh.example.org" } });
  fireEvent.click(dialog.getByRole("button", { name: "保存" }));

  expect(await screen.findByText("wh.example.org")).toBeDefined();
});
it("编辑选定城市的行政区时应写入该区读取时的版本", async () => {
  let body: unknown;
  server.use(
    http.put("*/api/v1/admin/regions/cities/cd/districts/:id", async ({ request, params }) => {
      body = { id: params.id, fields: await request.json() };
      return HttpResponse.json({ ...districtFixture, version: 8 });
    }),
  );
  await renderRoute("/admin/regions?cityCode=cd&districtCity=cd");
  fireEvent.click(await screen.findByRole("button", { name: "编辑行政区" }));
  fireEvent.change(screen.getByLabelText("行政区名称"), { target: { value: "锦江新区" } });
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(body).toEqual({
      id: districtFixture.id,
      fields: { name: "锦江新区", enabled: true, sortOrder: 0, expectedVersion: 7 },
    }),
  );
});
it("应用城市代码后应同步路由和管理请求的显式查询条件", async () => {
  const requests: { city: string | null; header: string | null }[] = [];
  server.use(
    http.get("*/api/v1/admin/regions/cities", ({ request }) => {
      requests.push({
        city: new URL(request.url).searchParams.get("cityCode"),
        header: request.headers.get("X-City-Code"),
      });
      return HttpResponse.json([cityFixture]);
    }),
  );
  const router = await renderRoute("/admin/regions");
  fireEvent.change(await screen.findByRole("textbox", { name: "城市代码" }), {
    target: { value: "cd" },
  });
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));

  await waitFor(() => expect(requests).toContainEqual({ city: "cd", header: null }));
  expect(router.state.location.search).toMatchObject({ cityCode: "cd" });
});
