import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();

it("访问未知路径时应显示中文 404 页，点击返回后应打开车库首页", async () => {
  server.use(
    http.get("*/api/v1/public/notices/active", () => HttpResponse.json([])),
    http.get("*/api/v1/public/collections", () => HttpResponse.json([])),
    http.get("*/api/v1/public/regions/current/districts", () => HttpResponse.json([])),
    http.get("*/api/v1/public/listings/filters", () => HttpResponse.json({})),
    http.get("*/api/v1/public/listings", () => HttpResponse.json({ items: [], totalElements: 0 })),
  );
  const router = await renderRoute("/unknown-page");
  expect(await screen.findByRole("heading", { name: "页面不存在或已迁移" })).toBeDefined();
  expect(screen.getByText("404")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "返回车库首页" }));

  expect(await screen.findByRole("heading", { name: "车库" })).toBeDefined();
  expect(router.state.location.pathname).toBe("/");
});
