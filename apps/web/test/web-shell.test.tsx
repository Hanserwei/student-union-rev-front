import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { beforeEach, expect, it } from "vitest";
import { contentServer } from "./fixtures/content-server";
import { renderRoute } from "./render-route";

const server = contentServer();
beforeEach(() => {
  server.use(
    http.get("*/api/v1/public/collections", () => HttpResponse.json([])),
    http.get("*/api/v1/public/announcements", () => HttpResponse.json({ items: [] })),
  );
});

it("从一级页进入搜索后收起底部导航，返回时恢复原选中项", async () => {
  await renderRoute("/collections");
  fireEvent.click(await screen.findByRole("link", { name: "搜索档案" }));

  await screen.findByRole("searchbox", { name: "搜索档案" });
  expect(screen.queryByRole("navigation", { name: "底部导航" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "返回" }));
  const navigation = within(await screen.findByRole("navigation", { name: "底部导航" }));
  expect(navigation.getByRole("link", { current: "page" }).textContent).toBe("专区");
});

it("切换一级页时桌面与手机导航均只标记当前路由", async () => {
  await renderRoute("/collections");
  const mobile = within(await screen.findByRole("navigation", { name: "底部导航" }));

  fireEvent.click(mobile.getByRole("link", { name: "发现" }));
  await screen.findByRole("heading", { name: "发现" });

  const desktop = within(screen.getByRole("navigation", { name: "主导航" }));
  for (const navigation of [mobile, desktop]) {
    expect(navigation.getByRole("link", { current: "page" }).textContent).toBe("发现");
  }
});
