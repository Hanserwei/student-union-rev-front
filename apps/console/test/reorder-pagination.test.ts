import { QueryClient } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { cityCollectionsAllOptions } from "../src/features/collections/api/collections";
import { catalogServer, collectionFixture } from "./catalog-fixtures";

const server = catalogServer();

it("同城专区超过二十页时仍能读取最后一条的排序版本", async () => {
  const total = 2001;
  server.use(
    http.get("*/api/v1/admin/collections", ({ request }) => {
      const query = new URL(request.url).searchParams;
      const size = Number(query.get("size"));
      const start = Number(query.get("page")) * size;
      const items = Array.from({ length: Math.min(size, total - start) }, (_, index) => ({
        ...collectionFixture,
        id: `53c3d15e-8cf9-4e1a-89a3-${String(start + index).padStart(12, "0")}`,
        sortOrder: start + index,
        version: start + index + 1,
      }));
      return HttpResponse.json({ items, totalElements: total });
    }),
  );

  const rows = await new QueryClient().fetchQuery(cityCollectionsAllOptions("cd"));

  expect(rows.at(-1)).toMatchObject({ sortOrder: 2000, version: 2001 });
});

it("分页结果超过服务端最大偏移时拒绝使用部分列表排序", async () => {
  server.use(
    http.get("*/api/v1/admin/collections", () =>
      HttpResponse.json({ items: [collectionFixture], totalElements: 10101 }),
    ),
  );

  const result = new QueryClient().fetchQuery(cityCollectionsAllOptions("cd"));

  await expect(result).rejects.toThrow("无法读取完整排序列表");
});
