import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { catalogServer, listingFixture } from "./catalog-fixtures";
import { deferred } from "./deferred";
import { renderRoute } from "./render-route";

const server = catalogServer();

it.each([
  { total: 0, lastPage: 0 },
  { total: 21, lastPage: 1 },
])("旧页码超出总记录数 $total 时应保留筛选并替换为末页", async ({ total, lastPage }) => {
  const pages: string[] = [];
  server.use(
    http.get("*/api/v1/admin/listings", ({ request }) => {
      const search = new URL(request.url).searchParams;
      pages.push(search.get("page") ?? "");
      return HttpResponse.json({
        items: total > 0 && search.get("page") === String(lastPage) ? [listingFixture] : [],
        totalElements: total,
      });
    }),
  );

  const router = await renderRoute("/admin/listings?cityCode=cd&q=青岚&page=2&size=20");

  await waitFor(() => expect(pages).toEqual(["2", String(lastPage)]));
  expect(router.state.location.search).toMatchObject({
    cityCode: "cd",
    q: "青岚",
    page: lastPage,
    size: 20,
  });
  expect(router.history.length).toBe(1);
  if (total > 0) expect(await screen.findByText("第 2 / 2 页")).toBeDefined();
});

it("总数缺省时应保留已访问页的上一页入口", async () => {
  server.use(
    http.get("*/api/v1/admin/listings", () => HttpResponse.json({ items: [listingFixture] })),
  );
  const router = await renderRoute("/admin/listings?page=2&size=20");
  await screen.findByText("第 3 页");

  fireEvent.click(screen.getByRole("button", { name: "上一页" }));

  await waitFor(() => expect(router.state.location.search).toMatchObject({ page: 1, size: 20 }));
});

it("重访过期深链时应等待本次查询确认新记录使该页重新有效", async () => {
  const fresh = deferred();
  let visits = 0;
  server.use(
    http.get("*/api/v1/admin/listings", async ({ request }) => {
      if (new URL(request.url).searchParams.get("page") === "2") {
        visits += 1;
        if (visits === 1) return HttpResponse.json({ items: [], totalElements: 21 });
        await fresh.promise;
        return HttpResponse.json({ items: [listingFixture], totalElements: 41 });
      }
      return HttpResponse.json({ items: [listingFixture], totalElements: 21 });
    }),
  );
  const router = await renderRoute("/admin/listings?page=2&size=20");
  await screen.findByText("第 2 / 2 页");
  await waitFor(() => expect(router.state.location.search).toMatchObject({ page: 1 }));

  await act(() => router.navigate({ to: "/admin/listings", search: { page: 2, size: 20 } }));
  await waitFor(() => expect(visits).toBe(2));
  fresh.resolve();

  await screen.findByText("第 3 / 3 页");
  expect(router.state.location.search).toMatchObject({ page: 2 });
});
