import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { cityFixture, districtFixture } from "./operations-server";
import { regionServer } from "./region-fixtures";
import { renderRoute } from "./render-route";

const server = regionServer();

it("城市列表至少有两项且未过滤时可打开独立排序弹窗并提交版本化排序请求", async () => {
  let cities: components["schemas"]["AdminCity"][] = [
    { ...cityFixture, code: "cd", name: "成都", sortOrder: 0, version: 3 },
    {
      ...cityFixture,
      code: "hz",
      name: "杭州",
      siteDomain: "hz.example.org",
      sortOrder: 1,
      version: 5,
    },
  ];
  let submitted: unknown;
  let hasCityHeader: boolean | undefined;
  server.use(
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json(cities)),
    http.patch("*/api/v1/admin/regions/cities/order", async ({ request }) => {
      hasCityHeader = request.headers.has("X-City-Code");
      submitted = await request.json();
      const [first, second] = cities;
      if (first && second) {
        cities = [
          { ...second, sortOrder: 0, version: 6 },
          { ...first, sortOrder: 1, version: 4 },
        ];
      }
      return HttpResponse.json(cities);
    }),
  );

  await renderRoute("/admin/regions");
  await screen.findByText("杭州");
  const reorderButton = screen.getByRole("button", { name: "调整排序" });
  expect(reorderButton).toHaveProperty("disabled", false);

  fireEvent.click(reorderButton);
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "上移 杭州" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(submitted).toEqual({
      items: [
        { code: "hz", expectedVersion: 5, sortOrder: 0 },
        { code: "cd", expectedVersion: 3, sortOrder: 1 },
      ],
    }),
  );
  expect(hasCityHeader).toBe(false);
});

it("行政区面板可打开独立排序弹窗提交 PATCH 排序", async () => {
  const secondId = "38419279-37b4-4412-9dd5-a34572995282";
  let districts: components["schemas"]["AdminDistrict"][] = [
    { ...districtFixture, sortOrder: 0, version: 7 },
    {
      ...districtFixture,
      id: secondId,
      code: "qingyang",
      name: "青羊区",
      sortOrder: 1,
      version: 2,
    },
  ];
  let submitted: unknown;
  server.use(
    http.get("*/api/v1/admin/regions/cities/cd/districts", () => HttpResponse.json(districts)),
    http.patch("*/api/v1/admin/regions/cities/cd/districts/order", async ({ request }) => {
      submitted = await request.json();
      const [first, second] = districts;
      if (first && second) {
        districts = [
          { ...second, sortOrder: 0, version: 3 },
          { ...first, sortOrder: 1, version: 8 },
        ];
      }
      return HttpResponse.json(districts);
    }),
  );

  await renderRoute("/admin/regions?districtCity=cd");
  await screen.findByText("青羊区");
  const reorderButtons = screen.getAllByRole("button", { name: "调整排序" });
  const districtReorder = reorderButtons.find((btn) => !btn.hasAttribute("disabled"));
  if (!districtReorder) throw new Error("未找到可用的行政区调整排序按钮");
  fireEvent.click(districtReorder);

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "上移 青羊区" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(submitted).toEqual({
      items: [
        { id: secondId, expectedVersion: 2, sortOrder: 0 },
        { id: districtFixture.id, expectedVersion: 7, sortOrder: 1 },
      ],
    }),
  );
});
