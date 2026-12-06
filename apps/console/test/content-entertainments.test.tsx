import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { chooseRowAction } from "./choose-option";
import { contentServer, id } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
const entertainmentCard = {
  id,
  cityCode: "cd",
  title: "夜游指南",
  category: "PRIVATE_CINEMA",
  summary: "周末探店",
  featured: false,
  publishStatus: "PUBLISHED",
  publishedAt: "2026-06-01T10:00:00Z",
  version: 5,
} satisfies components["schemas"]["AdminEntertainmentCard"];

it("娱乐文章未选择所属城市时在本地拦截创建并定位城市字段错误", async () => {
  const save = vi.fn();
  server.use(
    http.post("*/api/v1/admin/content/entertainments", () => {
      save();
      return HttpResponse.json({ version: 1 });
    }),
  );
  await renderRoute("/admin/content/entertainments/new");
  fireEvent.click(await screen.findByRole("button", { name: "创建娱乐文章" }));
  expect(await screen.findByText("请选择所属城市")).toBeDefined();
  expect(save).not.toHaveBeenCalled();
});

it("列表快捷切换娱乐文章精选应调用 featured 接口且不回退草稿，冲突后可刷新重试", async () => {
  let item: components["schemas"]["AdminEntertainmentCard"] = { ...entertainmentCard };
  const writes: unknown[] = [];
  server.use(
    http.get("*/api/v1/admin/content/entertainments", () =>
      HttpResponse.json({ items: [item], totalElements: 1 }),
    ),
    http.patch("*/api/v1/admin/content/entertainments/:id/featured", async ({ request }) => {
      const body = (await request.json()) as components["schemas"]["EntertainmentFeatureRequest"];
      writes.push(body);
      if (writes.length === 1) {
        item = { ...item, version: 6 };
        return HttpResponse.json(
          { code: "CONFLICT", detail: "版本已变化" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      item = { ...item, featured: body.featured, version: 7 };
      return HttpResponse.json({ id, version: 7 });
    }),
  );

  await renderRoute("/admin/content/entertainments");
  await chooseRowAction("设为精选", "夜游指南");
  fireEvent.click(screen.getByRole("button", { name: "确认设为精选" }));
  fireEvent.click(await screen.findByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  await chooseRowAction("设为精选", "夜游指南");
  fireEvent.click(screen.getByRole("button", { name: "确认设为精选" }));
  await waitFor(() => expect(writes).toHaveLength(2));
  expect(writes).toEqual([
    { expectedVersion: 5, featured: true },
    { expectedVersion: 6, featured: true },
  ]);
  const table = within(screen.getByRole("table"));
  expect(await table.findByText("精选")).toBeDefined();
  expect(table.getByText("已发布")).toBeDefined();
});
