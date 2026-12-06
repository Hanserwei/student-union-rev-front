import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseRowAction } from "./choose-option";
import { cityFixture } from "./operations-server";
import { regionServer } from "./region-fixtures";
import { renderRoute } from "./render-route";

const server = regionServer();
it("连续编辑站点时应使用刚保存的版本并显示最新资料", async () => {
  let city: components["schemas"]["AdminCity"] = { ...cityFixture };
  const versions: number[] = [];
  server.use(
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([city])),
    http.put<never, components["schemas"]["CityRevision"]>(
      "*/api/v1/admin/regions/cities/cd",
      async ({ request }) => {
        const { expectedVersion, sortOrder, ...fields } = await request.json();
        versions.push(expectedVersion);
        city = {
          ...city,
          ...fields,
          sortOrder: sortOrder ?? city.sortOrder,
          version: city.version + 1,
        };
        return HttpResponse.json(city);
      },
    ),
  );
  await renderRoute("/admin/regions");
  for (const domain of ["cd1.example.org", "cd2.example.org"]) {
    await chooseRowAction("编辑");
    fireEvent.change(screen.getByLabelText("站点域名"), { target: { value: domain } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await screen.findByText(domain);
  }
  expect(versions).toEqual([3, 4]);
});
it("停用城市必须填写理由并提交站点当前版本", async () => {
  let body: unknown;
  server.use(
    http.patch("*/api/v1/admin/regions/cities/cd/status", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ ...cityFixture, enabled: false, version: 4 });
    }),
  );
  await renderRoute("/admin/regions");
  await chooseRowAction("停用");
  const confirm = screen.getByRole("button", { name: "确认停用站点" });
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "  " } });
  expect(confirm).toHaveProperty("disabled", true);
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "  域名切换  " } });
  fireEvent.click(confirm);

  await waitFor(() =>
    expect(body).toEqual({ enabled: false, reason: "域名切换", expectedVersion: 3 }),
  );
});
it("在选中站点新建行政区后应刷新该站点行政区列表", async () => {
  let districts: components["schemas"]["AdminDistrict"][] = [];
  server.use(
    http.get("*/api/v1/admin/regions/cities/cd/districts", () => HttpResponse.json(districts)),
    http.post<never, components["schemas"]["DistrictCreation"]>(
      "*/api/v1/admin/regions/cities/cd/districts",
      async ({ request }) => {
        const { sortOrder, ...fields } = await request.json();
        districts = [
          {
            ...fields,
            sortOrder: sortOrder ?? 0,
            id: "28419279-37b4-4412-9dd5-a34572995281",
            cityCode: "cd",
            version: 0,
          },
        ];
        return HttpResponse.json(districts[0], { status: 201 });
      },
    ),
  );
  await renderRoute("/admin/regions");
  fireEvent.click(await screen.findByRole("button", { name: "管理行政区（1）" }));
  fireEvent.click(await screen.findByRole("button", { name: "新增行政区" }));
  fireEvent.change(screen.getByLabelText("行政区编码"), { target: { value: "qingyang" } });
  fireEvent.change(screen.getByLabelText("行政区名称"), { target: { value: "青羊区" } });
  fireEvent.click(screen.getByRole("button", { name: "保存" }));
  expect(await screen.findByText("青羊区")).toBeDefined();
});
