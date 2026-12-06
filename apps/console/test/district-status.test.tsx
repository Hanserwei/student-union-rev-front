import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseRowAction, expectRowActionDisabled } from "./choose-option";
import { deferred } from "./deferred";
import { districtFixture } from "./operations-server";
import { regionServer } from "./region-fixtures";
import { renderRoute } from "./render-route";

const server = regionServer();

it("启停行政区返回期间新建另一行政区时保留已输入的草稿", async () => {
  const response = deferred();
  server.use(
    http.put("*/api/v1/admin/regions/cities/cd/districts/:id", async () => {
      await response.promise;
      return HttpResponse.json({ ...districtFixture, enabled: false, version: 8 });
    }),
  );
  await renderRoute("/admin/regions?districtCity=cd");
  await chooseRowAction("停用", "锦江区");
  try {
    fireEvent.click(screen.getByRole("button", { name: "新增行政区" }));
    const form = within(await screen.findByRole("dialog"));
    fireEvent.change(form.getByLabelText("行政区名称"), { target: { value: "未保存的行政区" } });
  } finally {
    response.resolve();
  }
  const row = within(screen.getByRole("group", { name: "锦江区操作" }));
  await waitFor(() =>
    expect(row.getByRole("button", { name: "编辑" })).toHaveProperty("disabled", false),
  );
  expect(screen.getByLabelText("行政区名称")).toHaveProperty("value", "未保存的行政区");
});

it("行政区无需打开编辑弹窗即可在行内直接停用并解锁删除闭环", async () => {
  let districts: components["schemas"]["AdminDistrict"][] = [{ ...districtFixture }];
  const updates: unknown[] = [];
  let deletedBody: unknown;
  server.use(
    http.get("*/api/v1/admin/regions/cities/cd/districts", () => HttpResponse.json(districts)),
    http.put("*/api/v1/admin/regions/cities/cd/districts/:id", async ({ request }) => {
      const body = (await request.json()) as components["schemas"]["DistrictRevision"];
      updates.push(body);
      districts = [{ ...districtFixture, enabled: body.enabled, version: 8 }];
      return HttpResponse.json(districts[0]);
    }),
    http.delete("*/api/v1/admin/regions/cities/cd/districts/:id", async ({ request }) => {
      deletedBody = await request.json();
      districts = [];
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await renderRoute("/admin/regions?districtCity=cd");
  await expectRowActionDisabled("删除", "锦江区");

  await chooseRowAction("停用", "锦江区");
  await waitFor(() =>
    expect(updates).toEqual([{ name: "锦江区", sortOrder: 0, enabled: false, expectedVersion: 7 }]),
  );

  await waitFor(() => {
    const group = screen.getByRole("group", { name: "锦江区操作" });
    expect(within(group).getByRole("button", { name: "启用" })).toBeDefined();
    expect(within(group).getByRole("button", { name: "删除" })).toHaveProperty("disabled", false);
  });

  await chooseRowAction("删除", "锦江区");
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "合并片区" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除行政区" }));

  await waitFor(() => expect(deletedBody).toEqual({ expectedVersion: 8, reason: "合并片区" }));
  await screen.findByText("此城市尚无行政区。");
});
it("行政区行内启停遇到 409 冲突时展示顶部提示并支持刷新重试", async () => {
  let districts: components["schemas"]["AdminDistrict"][] = [{ ...districtFixture, version: 7 }];
  let attempts = 0;
  server.use(
    http.get("*/api/v1/admin/regions/cities/cd/districts", () => HttpResponse.json(districts)),
    http.put("*/api/v1/admin/regions/cities/cd/districts/:id", async ({ request }) => {
      attempts += 1;
      const body = (await request.json()) as components["schemas"]["DistrictRevision"];
      if (attempts === 1) {
        districts = [{ ...districtFixture, version: 9 }];
        return HttpResponse.json(
          { code: "CONFLICT", detail: "行政区已被他人修改" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      expect(body).toEqual({ name: "锦江区", sortOrder: 0, enabled: false, expectedVersion: 9 });
      districts = [{ ...districtFixture, enabled: false, version: 10 }];
      return HttpResponse.json(districts[0]);
    }),
  );

  await renderRoute("/admin/regions?districtCity=cd");
  await chooseRowAction("停用", "锦江区");
  expect(await screen.findByText("行政区已被他人修改")).toBeDefined();
  await expectRowActionDisabled("停用", "锦江区");
  fireEvent.click(screen.getByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.queryByText("行政区已被他人修改")).toBeNull());

  await chooseRowAction("停用", "锦江区");
  await waitFor(() => {
    const group = screen.getByRole("group", { name: "锦江区操作" });
    expect(within(group).getByRole("button", { name: "启用" })).toBeDefined();
  });
});
