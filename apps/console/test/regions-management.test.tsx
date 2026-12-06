import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseRowAction, expectRowActionDisabled } from "./choose-option";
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
        const { sortOrder, ...body }: components["schemas"]["CityCreation"] = await request.json();
        expect(sortOrder).toBeUndefined();
        cities = [{ ...body, sortOrder: 0, districtCount: 0, version: 1 }];
        return HttpResponse.json(cities[0], { status: 201 });
      },
    ),
  );
  await renderRoute("/admin/regions");
  fireEvent.click(await screen.findByRole("button", { name: "新建城市" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.queryByLabelText("排序")).toBeNull();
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
  await chooseRowAction("编辑", "锦江区");
  fireEvent.change(screen.getByLabelText("行政区名称"), { target: { value: "锦江新区" } });
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(body).toEqual({
      id: districtFixture.id,
      fields: { name: "锦江新区", enabled: true, expectedVersion: 7 },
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
it("启用中城市与启用中行政区禁用删除；停用且无行政区的城市删除后关闭分栏", async () => {
  let cities: components["schemas"]["AdminCity"][] = [
    cityFixture,
    {
      ...cityFixture,
      code: "hz",
      name: "杭州",
      siteDomain: "hz.example.org",
      enabled: false,
      districtCount: 0,
      version: 9,
    },
  ];
  let deletedBody: unknown;
  let hasCityHeader: boolean | undefined;
  server.use(
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json(cities)),
    http.get("*/api/v1/admin/regions/cities/hz/districts", () => HttpResponse.json([])),
    http.delete("*/api/v1/admin/regions/cities/hz", async ({ request }) => {
      hasCityHeader = request.headers.has("X-City-Code");
      deletedBody = await request.json();
      cities = cities.filter((c) => c.code !== "hz");
      return new HttpResponse(null, { status: 204 });
    }),
  );

  const router = await renderRoute("/admin/regions?districtCity=hz");
  await expectRowActionDisabled("删除", "成都");

  await chooseRowAction("删除", "杭州");
  const dialog = within(await screen.findByRole("dialog"));
  const confirm = dialog.getByRole("button", { name: "确认删除城市" });
  expect(confirm).toHaveProperty("disabled", true);
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: "  站点下线清理  " } });
  fireEvent.click(confirm);

  await waitFor(() => expect(deletedBody).toEqual({ expectedVersion: 9, reason: "站点下线清理" }));
  expect(hasCityHeader).toBe(false);
  await waitFor(() => expect(router.state.location.search).not.toHaveProperty("districtCity"));
});
it("停用行政区删除时提交版本与理由，遇到 409 冲突展示提示并支持刷新", async () => {
  let districts: components["schemas"]["AdminDistrict"][] = [
    { ...districtFixture, enabled: false, version: 7 },
  ];
  let attempts = 0;
  server.use(
    http.get("*/api/v1/admin/regions/cities/cd/districts", () => HttpResponse.json(districts)),
    http.delete("*/api/v1/admin/regions/cities/cd/districts/:id", async ({ request }) => {
      attempts += 1;
      const body = (await request.json()) as components["schemas"]["VersionedReasonRequest"];
      if (attempts === 1) {
        districts = [{ ...districtFixture, enabled: false, version: 10 }];
        return HttpResponse.json(
          { code: "CONFLICT", detail: "行政区版本已变更" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      expect(body).toEqual({ expectedVersion: 10, reason: "重复行政区" });
      districts = [];
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await renderRoute("/admin/regions?districtCity=cd");
  await chooseRowAction("删除", "锦江区");
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "重复行政区" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除行政区" }));
  fireEvent.click(await screen.findByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  await chooseRowAction("删除", "锦江区");
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "重复行政区" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除行政区" }));
  await screen.findByText("此城市尚无行政区。");
});
it("打开行政区分栏后仅将对应城市的管理按钮标记为选中", async () => {
  const hzCity: components["schemas"]["AdminCity"] = {
    ...cityFixture,
    code: "hz",
    name: "杭州",
    siteDomain: "hz.example.org",
    districtCount: 2,
    version: 2,
  };
  server.use(
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([cityFixture, hzCity])),
    http.get("*/api/v1/admin/regions/cities/hz/districts", () => HttpResponse.json([])),
  );

  await renderRoute("/admin/regions");
  const cdButton = await screen.findByRole("button", { name: "管理行政区（1）" });
  const hzButton = screen.getByRole("button", { name: "管理行政区（2）" });
  expect(cdButton.getAttribute("aria-pressed")).toBe("false");
  expect(hzButton.getAttribute("aria-pressed")).toBe("false");

  fireEvent.click(hzButton);

  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "管理行政区（2）" }).getAttribute("aria-pressed"),
    ).toBe("true"),
  );
  expect(screen.getByRole("button", { name: "管理行政区（1）" }).getAttribute("aria-pressed")).toBe(
    "false",
  );
  expect(await screen.findByText("杭州 · 行政区")).toBeDefined();
});
