import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { parseDistrictBatchLines } from "../src/features/regions/schemas/batch";
import { cityFixture, districtFixture } from "./operations-server";
import { regionServer } from "./region-fixtures";
import { renderRoute } from "./render-route";

const server = regionServer();

const secondCity: components["schemas"]["AdminCity"] = {
  ...cityFixture,
  code: "hz",
  name: "杭州",
  siteDomain: "hz.example.org",
  enabled: false,
  districtCount: 0,
  version: 9,
};

const secondDistrict: components["schemas"]["AdminDistrict"] = {
  ...districtFixture,
  id: "99a9e1a0-c541-4a7f-83fb-b310327e90a2",
  code: "wuhou",
  name: "武侯区",
  enabled: false,
  sortOrder: 2,
  version: 4,
};

it("批量新增行政区解析应校验缺失字段、重码与 50 条上限", () => {
  const invalid = parseDistrictBatchLines("wuhou,武侯区\nWUHOU,重复\nincomplete");
  expect(invalid.errors).toHaveLength(2);

  const over = parseDistrictBatchLines(
    Array.from({ length: 51 }, (_, i) => `d${i},区${i}`).join("\n"),
  );
  expect(over.errors.some((e) => e.includes("最多批量新增 50 个"))).toBe(true);
});

it("城市列表支持按 code 批量启停与批量删除，删除已展开城市后自动收起行政区分栏", async () => {
  let statusBody: unknown;
  let deleteBody: unknown;
  let cityHeader: string | null = null;
  let cities: components["schemas"]["AdminCity"][] = [cityFixture, secondCity];

  server.use(
    http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json(cities)),
    http.get("*/api/v1/admin/regions/cities/hz/districts", () => HttpResponse.json([])),
    http.post("*/api/v1/admin/regions/cities/batch-status", async ({ request }) => {
      cityHeader = request.headers.get("X-City-Code");
      statusBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: [
          { id: "cd", status: "SUCCEEDED", version: 5 },
          { id: "hz", status: "SUCCEEDED", version: 10 },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/regions/cities/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      cities = [cityFixture];
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: "hz", status: "SUCCEEDED", version: 10 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  const router = await renderRoute("/admin/regions?districtCity=hz");
  await screen.findByText("hz.example.org");

  const cityTable = screen.getAllByRole("table")[0] as HTMLElement;
  const boxes = within(cityTable).getAllByRole("checkbox");
  fireEvent.click(boxes[1] as HTMLElement);
  fireEvent.click(boxes[2] as HTMLElement);

  fireEvent.click(screen.getByRole("button", { name: "批量停用" }));
  const statusDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(statusDialog.getByRole("button", { name: "确认批量停用城市" }));

  await waitFor(() =>
    expect(statusBody).toEqual({
      enabled: false,
      items: [
        { code: "cd", expectedVersion: 3 },
        { code: "hz", expectedVersion: 9 },
      ],
    }),
  );
  expect(cityHeader).toBeNull();
  await waitFor(() => expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull());

  // 勾选杭州并批量删除 -> 收起行政区分栏
  const boxesAfter = within(cityTable).getAllByRole("checkbox");
  fireEvent.click(boxesAfter[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量删除" }));
  const reasonDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(reasonDialog.getByLabelText("操作理由"), { target: { value: "下线停运站点" } });
  fireEvent.click(reasonDialog.getByRole("button", { name: "确认批量删除城市" }));

  await waitFor(() =>
    expect(deleteBody).toEqual({
      reason: "下线停运站点",
      items: [{ code: "hz", expectedVersion: 9 }],
    }),
  );
  await waitFor(() => expect(router.state.location.search).not.toHaveProperty("districtCity"));
});

it("行政区子面板支持批量新增、批量启停与批量删除，并展示部分失败明细", async () => {
  let createBody: unknown;
  let statusBody: unknown;
  let deleteBody: unknown;

  server.use(
    http.get("*/api/v1/admin/regions/cities/cd/districts", () =>
      HttpResponse.json([districtFixture, secondDistrict]),
    ),
    http.post("*/api/v1/admin/regions/cities/cd/districts/batch-create", async ({ request }) => {
      createBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: "gaoxin", status: "SUCCEEDED", version: 0 },
          {
            id: "jinjiang",
            status: "FAILED",
            errorCode: "CONFLICT",
            detail: "行政区编码 jinjiang 已存在",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/regions/cities/cd/districts/batch-status", async ({ request }) => {
      statusBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: [
          { id: districtFixture.id, status: "SUCCEEDED", version: 8 },
          { id: secondDistrict.id ?? "", status: "SUCCEEDED", version: 5 },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/regions/cities/cd/districts/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      return HttpResponse.json({
        totalCount: 1,
        succeededCount: 1,
        failedCount: 0,
        items: [{ id: secondDistrict.id ?? "", status: "SUCCEEDED", version: 5 }],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute("/admin/regions?districtCity=cd");
  await screen.findByText("武侯区");

  // 批量新增行政区
  fireEvent.click(screen.getByRole("button", { name: "批量新增" }));
  const createDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(createDialog.getByLabelText(/批量录入/), {
    target: { value: "gaoxin,高新区\njinjiang,锦江区" },
  });
  fireEvent.click(createDialog.getByRole("button", { name: "确认批量新增（2）" }));

  await waitFor(() =>
    expect(createBody).toEqual({
      items: [
        { code: "gaoxin", name: "高新区", enabled: true },
        { code: "jinjiang", name: "锦江区", enabled: true },
      ],
    }),
  );

  const createResult = within(await screen.findByRole("dialog"));
  expect(createResult.getByText("批量新增行政区结果")).toBeDefined();
  expect(createResult.getByText("锦江区（jinjiang）")).toBeDefined();
  expect(createResult.getByText("行政区编码 jinjiang 已存在")).toBeDefined();
  fireEvent.click(createResult.getByRole("button", { name: "关闭并刷新列表" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  // 行政区表格（第 2 个 table）批量启用
  const districtTable = screen.getAllByRole("table")[1] as HTMLElement;
  const boxes = within(districtTable).getAllByRole("checkbox");
  fireEvent.click(boxes[1] as HTMLElement);
  fireEvent.click(boxes[2] as HTMLElement);

  fireEvent.click(screen.getByRole("button", { name: "批量启用" }));
  const statusDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(statusDialog.getByRole("button", { name: "确认批量启用行政区" }));

  await waitFor(() =>
    expect(statusBody).toEqual({
      enabled: true,
      items: [
        { id: districtFixture.id, expectedVersion: 7 },
        { id: secondDistrict.id, expectedVersion: 4 },
      ],
    }),
  );
  await waitFor(() => expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull());

  // 批量删除武侯区
  const boxesAfter = within(districtTable).getAllByRole("checkbox");
  fireEvent.click(boxesAfter[2] as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "批量删除" }));
  const reasonDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(reasonDialog.getByLabelText("操作理由"), { target: { value: "合并行政区" } });
  fireEvent.click(reasonDialog.getByRole("button", { name: "确认批量删除行政区" }));

  await waitFor(() =>
    expect(deleteBody).toEqual({
      reason: "合并行政区",
      items: [{ id: secondDistrict.id, expectedVersion: 4 }],
    }),
  );
});
